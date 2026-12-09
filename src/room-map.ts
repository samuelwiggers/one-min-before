import type { ActionKind } from './simulation.ts'

export const tileSize = 16
export const columns = 24
export const rows = 12

export type Tile = Readonly<{ x: number; y: number }>

export const entrance: Tile = { x: 3, y: 5 }
export const lia: Tile = { x: 21, y: 5 }
export const stations = [
  { x: 3, y: 3, kind: 'use-intercom', name: 'Interfone', sign: 'INTERFONE' },
  { x: 10, y: 3, kind: 'route-reserve', name: 'Painel elétrico', sign: 'PAINEL' },
  { x: 18, y: 5, kind: 'read-door-log', name: 'Registro da porta', sign: 'PORTA' },
] as const satisfies readonly (Tile & { kind: ActionKind; name: string; sign: string })[]

export function isWall({ x, y }: Tile) {
  return x <= 0 || x >= columns - 1 || y <= 0 || y >= rows - 1 || x === 18
}

export function stationNear(tile: Tile) {
  return stations.find(station => Math.abs(tile.x - station.x) + Math.abs(tile.y - station.y) === 1)
}

export function isWalkable(tile: Tile) {
  return !isWall(tile) && !stations.some(station => station.x === tile.x && station.y === tile.y)
}
