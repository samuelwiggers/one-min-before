import assert from 'node:assert/strict'
import test from 'node:test'
import { original } from '../src/demo.ts'
import { forkReplay, parseReplay, simulate } from '../src/simulation.ts'

test('replay versionado reproduz o mesmo estado e desfecho após serialização', () => {
  const expected = simulate(original)
  const imported = parseReplay(JSON.parse(JSON.stringify(original)))
  assert.deepEqual(simulate(imported), expected)
  assert.equal(expected.outcome, 'isolated')
})

test('queda, verificação da porta e ação no mesmo segundo têm ordem explícita', () => {
  const { timeline, outcome } = simulate(original, 40)
  assert.deepEqual(timeline.filter(entry => entry.at === 40).map(entry => entry.message), [
    'mainPowerLost', 'doorLocked', 'reserveTooLate',
  ])
  assert.equal(outcome, null)
  assert.equal(simulate(original, 39).timeline.at(-1)?.message, 'doorLog')
})

test('ações no mesmo segundo seguem a ordem do registro', () => {
  const replay = forkReplay(original, 0, [
    { at: 23, kind: 'read-door-log' },
    { at: 23, kind: 'use-intercom' },
  ])
  assert.deepEqual(simulate(replay, 23).timeline.map(entry => entry.message), [
    'opening', 'doorLog', 'intercom',
  ])
})

test('ramificar preserva o original e muda o desfecho ao antecipar a reserva', () => {
  const before = structuredClone(original)
  const alternative = forkReplay(original, 2, [{ at: 39, kind: 'route-reserve' }])

  assert.deepEqual(alternative.actions.slice(0, 2), before.actions.slice(0, 2))
  assert.deepEqual(simulate(alternative, 38), simulate(before, 38))
  assert.equal(alternative.actions[2].order, 2)
  assert.equal(simulate(alternative).outcome, 'rescued')
  assert.deepEqual(original, before)
  assert.equal(simulate(original).outcome, 'isolated')
})

test('rejeita versão, ação, duração e ordem inválidas e ramificação anterior ao prefixo', () => {
  assert.throws(() => parseReplay({ ...original, version: 2 }))
  for (const change of [{ at: 61 }, { at: 8.5 }, { kind: 'unknown' }, { order: 1 }]) {
    assert.throws(() => parseReplay({ ...original, actions: [{ ...original.actions[0], ...change }] }))
  }
  assert.throws(() => parseReplay({
    ...original,
    actions: [original.actions[0], { ...original.actions[1], at: 7 }],
  }))
  assert.throws(() => forkReplay(original, 4, []))
  assert.throws(() => forkReplay(original, 2, [{ at: 22, kind: 'route-reserve' }]))
})
