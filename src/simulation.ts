export const scenario = {
  id: 'estacao-aurora',
  version: 1,
  duration: 60,
  transferAt: 40,
} as const

export const actionKinds = ['use-intercom', 'read-door-log', 'route-reserve'] as const
export type ActionKind = typeof actionKinds[number]

export type Action = Readonly<{
  at: number
  order: number
  kind: ActionKind
}>

export type Replay = Readonly<{
  scenarioId: typeof scenario.id
  version: typeof scenario.version
  actions: readonly Action[]
}>

export type Outcome = 'rescued' | 'isolated'

export const sceneText = {
  opening: 'Estação Aurora. O alimentador principal vai cair. Lia está no vestíbulo.',
  intercom: 'Lia: Estou junto à porta interna. Ainda consigo ouvir o ventilador.',
  doorLog: 'Registro: a porta interna usa o circuito auxiliar. Sem energia nesse circuito, a trava permanece fechada.',
  reserveRouted: 'Painel: reserva direcionada ao circuito auxiliar.',
  reserveTooLate: 'Painel: a transferência já ocorreu. O seletor está bloqueado.',
  mainPowerLost: 'O alimentador principal caiu.',
  doorOpened: 'A trava abriu e Lia entrou na sala.',
  doorLocked: 'A trava permaneceu fechada. Lia ficou isolada no vestíbulo.',
  rescued: 'Lia está em segurança.',
  isolated: 'O minuto acabou com Lia do outro lado da porta.',
} as const

type Entry = Readonly<{ at: number; message: keyof typeof sceneText }>

export function parseReplay(input: unknown): Replay {
  if (typeof input !== 'object' || input === null ||
      !('scenarioId' in input) || input.scenarioId !== scenario.id ||
      !('version' in input) || input.version !== scenario.version ||
      !('actions' in input) || !Array.isArray(input.actions)) {
    throw new Error('Cenário, versão ou registro de ações inválido.')
  }

  const actions: Action[] = []
  for (const raw of input.actions as unknown[]) {
    if (typeof raw !== 'object' || raw === null ||
        !('at' in raw) || typeof raw.at !== 'number' || !Number.isInteger(raw.at) ||
        raw.at < 0 || raw.at > scenario.duration ||
        !('order' in raw) || raw.order !== actions.length ||
        !('kind' in raw) || !actionKinds.some(kind => kind === raw.kind)) {
      throw new Error('Ação inválida.')
    }

    const previous = actions.at(-1)
    if (previous && raw.at < previous.at) {
      throw new Error('Instantes fora de ordem.')
    }

    actions.push({ at: raw.at, order: raw.order, kind: raw.kind as ActionKind })
  }

  return { scenarioId: scenario.id, version: scenario.version, actions }
}

export function simulate(input: Replay, until: number = scenario.duration) {
  const replay = parseReplay(input)
  if (!Number.isInteger(until) || until < 0 || until > scenario.duration) {
    throw new Error('Instante da simulação inválido.')
  }

  const timeline: Entry[] = [{ at: 0, message: 'opening' }]
  let reserveRouted = false
  let outcome: Outcome | null = null

  const events = [
    { at: scenario.transferAt, run: () => {
      timeline.push({ at: scenario.transferAt, message: 'mainPowerLost' })
    } },
    { at: scenario.transferAt, run: () => {
      outcome = reserveRouted ? 'rescued' : 'isolated'
      timeline.push({ at: scenario.transferAt, message: reserveRouted ? 'doorOpened' : 'doorLocked' })
    } },
    { at: scenario.duration, run: () => {
      timeline.push({ at: scenario.duration, message: reserveRouted ? 'rescued' : 'isolated' })
    } },
  ]

  let nextEvent = 0
  function runEventsThrough(at: number) {
    while (nextEvent < events.length && events[nextEvent].at <= at) {
      events[nextEvent].run()
      nextEvent += 1
    }
  }

  for (const action of replay.actions) {
    if (action.at > until) break
    runEventsThrough(action.at)

    switch (action.kind) {
      case 'use-intercom':
        timeline.push({ at: action.at, message: 'intercom' })
        break
      case 'read-door-log':
        timeline.push({ at: action.at, message: 'doorLog' })
        break
      case 'route-reserve':
        if (action.at < scenario.transferAt) reserveRouted = true
        timeline.push({
          at: action.at,
          message: action.at < scenario.transferAt ? 'reserveRouted' : 'reserveTooLate',
        })
        break
    }
  }

  runEventsThrough(until)
  return {
    at: until,
    reserveRouted,
    outcome: until === scenario.duration ? outcome : null,
    timeline,
  }
}

export function forkReplay(
  input: Replay,
  keepActions: number,
  changes: readonly Omit<Action, 'order'>[],
): Replay {
  const parent = parseReplay(input)
  if (!Number.isInteger(keepActions) || keepActions < 0 || keepActions > parent.actions.length) {
    throw new Error('Ponto de ramificação inválido.')
  }

  return parseReplay({
    ...parent,
    actions: [
      ...parent.actions.slice(0, keepActions),
      ...changes.map((action, index) => ({ ...action, order: keepActions + index })),
    ],
  })
}
