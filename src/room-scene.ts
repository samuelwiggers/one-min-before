import Phaser from 'phaser'
import { columns, entrance, isWalkable, isWall, lia, rows, stationNear, stations, tileSize } from './room-map.ts'
import type { Tile } from './room-map.ts'

const floor = [0x263b3d, 0x293e40]
const steel = 0x4d6667
const amber = 0xffc77c

function paintPerson(art: Phaser.GameObjects.Graphics, jacket: number, visor: number) {
  art.fillStyle(0x142122).fillRect(-6, 6, 12, 3)
    .fillStyle(0x152728).fillRect(-4, 4, 3, 4).fillRect(1, 4, 3, 4)
    .fillStyle(jacket).fillRect(-5, -2, 10, 7).fillRect(-6, 0, 2, 4).fillRect(4, 0, 2, 4)
    .fillStyle(0xe6b990).fillRect(-3, -6, 6, 5)
    .fillStyle(0xe7e5c9).fillRect(-4, -8, 8, 3)
    .fillStyle(visor).fillRect(-3, -4, 6, 2)
    .fillStyle(0xf0df9a).fillRect(1, 0, 2, 2)
}

export class RoomScene extends Phaser.Scene {
  private tile: Tile = entrance
  private player!: Phaser.GameObjects.Graphics
  private reserveLamp!: Phaser.GameObjects.Rectangle

  constructor(private readonly onReady: () => void) {
    super('aurora')
  }

  create() {
    const room = this.add.graphics()
    for (let y = 0; y < rows; y += 1) {
      for (let x = 0; x < columns; x += 1) {
        const left = x * tileSize
        const top = y * tileSize
        if (isWall({ x, y })) {
          room.fillStyle(0x152426).fillRect(left, top, tileSize, tileSize)
            .fillStyle(steel).fillRect(left, top, tileSize - 1, 3)
            .fillStyle(0x304749).fillRect(left + 1, top + 4, tileSize - 3, 7)
          continue
        }
        room.fillStyle(x > 18 ? 0x293435 : floor[(x + y) % 2])
          .fillRect(left, top, tileSize - 1, tileSize - 1)
          .fillStyle(0x304849).fillRect(left + 2, top + 2, 2, 1)
      }
    }

    room.fillStyle(0x435654).fillRect(22, 125, 251, 2).fillRect(22, 147, 251, 2)
    for (let x = 276; x < 286; x += 4) {
      room.fillStyle(amber).fillRect(x, 76, 2, 5).fillRect(x, 100, 2, 5)
    }

    for (const station of stations) {
      const x = station.x * tileSize
      const y = station.y * tileSize
      room.fillStyle(0x121e20).fillRect(x + 1, y + 1, 15, 16)
        .fillStyle(steel).fillRect(x + 2, y, 12, 13)
        .fillStyle(0x192b2e).fillRect(x + 4, y + 2, 8, 7)
        .fillStyle(amber).fillRect(x + 5, y + 4, 5, 2)
      this.add.text(x + 8, y - 4, station.sign, {
        fontFamily: 'monospace', fontSize: '8px', color: '#d5dfd0',
      }).setOrigin(0.5, 1)
    }
    const panel = stations[1]
    this.reserveLamp = this.add.rectangle(panel.x * tileSize + 10, panel.y * tileSize + 11, 3, 2, steel)

    const liaArt = this.add.graphics({ x: lia.x * tileSize + 8, y: lia.y * tileSize + 8 })
    paintPerson(liaArt, 0xd28c65, 0x464c5c)
    this.add.text(liaArt.x, liaArt.y - 11, 'LIA', {
      fontFamily: 'monospace', fontSize: '8px', color: '#e6b990',
    }).setOrigin(0.5, 1)

    this.player = this.add.graphics({ x: this.tile.x * tileSize + 8, y: this.tile.y * tileSize + 8 })
    paintPerson(this.player, 0x72b9a4, 0x24474f)
    this.onReady()
  }

  move(dx: number, dy: number) {
    const next = { x: this.tile.x + dx, y: this.tile.y + dy }
    if (!isWalkable(next)) return

    this.tile = next
    this.tweens.killTweensOf(this.player)
    this.tweens.add({ targets: this.player, x: next.x * tileSize + 8, y: next.y * tileSize + 8, duration: 90 })
  }

  nearby() {
    return stationNear(this.tile)
  }

  showReserve(routed: boolean) {
    this.reserveLamp.setFillStyle(routed ? 0xd3f49a : steel)
  }
}
