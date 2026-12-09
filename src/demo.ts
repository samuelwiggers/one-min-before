import { forkReplay, parseReplay, sceneText, simulate } from './simulation.ts'

export const original = parseReplay({
  scenarioId: 'estacao-aurora',
  version: 1,
  actions: [
    { at: 8, order: 0, kind: 'use-intercom' },
    { at: 23, order: 1, kind: 'read-door-log' },
    { at: 40, order: 2, kind: 'route-reserve' },
  ],
})

if (import.meta.main) {
  const alternative = forkReplay(original, 2, [{ at: 39, kind: 'route-reserve' }])
  for (const replay of [original, alternative]) {
    for (const entry of simulate(replay).timeline) {
      console.log(`[${entry.at}s] ${sceneText[entry.message]}`)
    }
    console.log()
  }
}
