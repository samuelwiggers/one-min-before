import { useState } from 'react'
import { createRoot } from 'react-dom/client'
import { forkReplay, scenario, sceneText, simulate } from './simulation.ts'
import type { ActionKind, Replay } from './simulation.ts'
import './style.css'

type Branch = {
  id: number
  head: number
  replay: Replay
  origin?: { id: number; at: number; shared: number }
}

const initial: Branch = {
  id: 1, head: 0,
  replay: { scenarioId: scenario.id, version: scenario.version, actions: [] },
}

const controls = [
  { kind: 'use-intercom', label: 'Chamar no interfone', device: 'Interfone' },
  { kind: 'route-reserve', label: 'Direcionar reserva', device: 'Painel elétrico' },
  { kind: 'read-door-log', label: 'Ler registro da porta', device: 'Porta interna' },
] as const

const actionLabel = (kind: ActionKind) => controls.find(control => control.kind === kind)?.label

function App() {
  const [branches, setBranches] = useState<Branch[]>([initial])
  const [selected, setSelected] = useState(1)
  const [at, setAt] = useState(0)
  const branch = branches.find(item => item.id === selected)!
  const snapshot = simulate(branch.replay, at)
  const reviewing = at < branch.head
  const canAct = !reviewing && at < scenario.duration

  function updateBranch(updated: Branch) {
    setBranches(current => current.map(item => item.id === updated.id ? updated : item))
  }

  function advance(seconds: number) {
    const next = Math.min(at + seconds, scenario.duration)
    setAt(next)
    updateBranch({ ...branch, head: next })
  }

  function act(kind: ActionKind) {
    if (!canAct) return
    const replay = forkReplay(branch.replay, branch.replay.actions.length, [{ at, kind }])
    updateBranch({ ...branch, replay })
  }

  function branchHere() {
    const shared = branch.replay.actions.filter(action => action.at <= at).length
    const child: Branch = {
      id: branches.length + 1,
      head: at,
      replay: forkReplay(branch.replay, shared, []),
      origin: { id: branch.id, at, shared },
    }
    setBranches(current => [...current, child])
    setSelected(child.id)
  }

  return (
    <main className="shell">
      <header className="page-header">
        <div>
          <p className="station">Estação Aurora / Sala de controle</p>
          <h1>Um minuto antes</h1>
        </div>
        <div className="clock" aria-label={at + ' segundos de 60'}>{at === scenario.duration ? '01:00' : '00:' + String(at).padStart(2, '0')}</div>
      </header>

      <section className="room" aria-label="Sala de controle">
        {controls.map(({ kind, label, device }) => (
          <div className={'device ' + kind} key={kind}>
            <span className="device-name">{device}</span>
            <div className="device-face" aria-hidden="true">
              <span className="indicator" data-on={kind === 'route-reserve' && snapshot.reserveRouted} />
              <span className="device-detail" />
            </div>
            <button onClick={() => act(kind)} disabled={!canAct}>{label}</button>
          </div>
        ))}
      </section>

      <div className="workspace">
        <section className="panel">
          <h2>Linha do tempo</h2>
          <div className="timeline-control">
            <label htmlFor="time">Segundo {at} de {branch.head} registrado</label>
            <input id="time" type="range" min="0" max={branch.head} value={at}
              disabled={branch.head === 0} onChange={event => setAt(Number(event.target.value))} />
          </div>
          <div className="actions">
            <button disabled={at === 0} onClick={() => setAt(Math.max(0, at - 1))}>Voltar 1 s</button>
            <button disabled={!canAct} onClick={() => advance(1)}>Avançar 1 s</button>
            <button disabled={!canAct} onClick={() => advance(10)}>Avançar 10 s</button>
            <button disabled={!reviewing} onClick={() => setAt(branch.head)}>Ir ao presente</button>
            <button className="accent" disabled={!reviewing} onClick={branchHere}>Ramificar aqui</button>
          </div>
          <p className="feedback" role="status">
            {reviewing ? 'Você está revendo o passado. Ramifique para agir a partir deste segundo.'
              : sceneText[snapshot.timeline.at(-1)!.message]}
          </p>
          <ol className="log" aria-label="Registro de eventos">
            {snapshot.timeline.map((entry, index) => (
              <li key={index}><time>{entry.at} s</time><span>{sceneText[entry.message]}</span></li>
            ))}
          </ol>
        </section>

        <section className="panel branches">
          <h2>Ramificações</h2>
          {branches.map(item => {
            const end = simulate(item.replay, item.head).outcome
            const origin = item.origin
            const parent = origin && branches.find(candidate => candidate.id === origin.id)!
            const childAction = origin && item.replay.actions[origin.shared]
            const parentAction = origin && parent?.replay.actions[origin.shared]
            return (
              <div className="branch" key={item.id}>
                <button aria-pressed={selected === item.id} onClick={() => {
                  setSelected(item.id)
                  setAt(item.head)
                }}>{item.id === 1 ? 'Linha original' : 'Linha ' + item.id}</button>
                <p>{end ? sceneText[end] : 'Em andamento · ' + item.head + ' s'}</p>
                {origin && <small>Abriu aos {origin.at} s a partir da linha {origin.id}, após {origin.shared} ações compartilhadas.
                  {parentAction && <> Na linha {origin.id}, {actionLabel(parentAction.kind)} aos {parentAction.at} s.</>}
                  {childAction && <> Nesta linha, {actionLabel(childAction.kind)} aos {childAction.at} s.</>}
                </small>}
              </div>
            )
          })}
        </section>
      </div>
    </main>
  )
}

createRoot(document.getElementById('root')!).render(<App />)
