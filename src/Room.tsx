import { useEffect, useRef, useState } from 'react'
import type { KeyboardEvent } from 'react'
import Phaser from 'phaser'
import { columns, rows, tileSize } from './room-map.ts'
import { RoomScene } from './room-scene.ts'
import type { ActionKind } from './simulation.ts'

const movement: Readonly<Partial<Record<string, readonly [number, number]>>> = {
  arrowup: [0, -1], w: [0, -1],
  arrowdown: [0, 1], s: [0, 1],
  arrowleft: [-1, 0], a: [-1, 0],
  arrowright: [1, 0], d: [1, 0],
}

type Props = {
  canAct: boolean
  reserveRouted: boolean
  onAction: (kind: ActionKind) => void
}

export function Room({ canAct, reserveRouted, onAction }: Props) {
  const mount = useRef<HTMLDivElement>(null)
  const scene = useRef<RoomScene | null>(null)
  const [ready, setReady] = useState(false)
  const [nearby, setNearby] = useState<ReturnType<RoomScene['nearby']>>()

  useEffect(() => {
    if (!mount.current) return

    let active = true
    const room = new RoomScene(() => {
      if (active) {
        scene.current = room
        setReady(true)
      }
    })
    const game = new Phaser.Game({
      type: Phaser.CANVAS,
      parent: mount.current,
      width: columns * tileSize,
      height: rows * tileSize,
      pixelArt: true,
      input: false,
      audio: { noAudio: true },
      scene: room,
    })

    return () => {
      active = false
      scene.current = null
      game.destroy(true)
    }
  }, [])

  useEffect(() => {
    scene.current?.showReserve(reserveRouted)
  }, [ready, reserveRouted])

  function handleKey(event: KeyboardEvent<HTMLDivElement>) {
    const room = scene.current
    if (!room || event.altKey || event.ctrlKey || event.metaKey) return

    const key = event.key.toLowerCase()
    const direction = movement[key]
    if (direction) {
      event.preventDefault()
      room.move(...direction)
      setNearby(room.nearby())
    } else if (key === 'e' && !event.repeat && canAct) {
      const station = room.nearby()
      if (station) onAction(station.kind)
    }
  }

  return (
    <section className="room" aria-label="Sala de controle">
      <p id="room-controls" className="room-controls">Selecione a sala. Use WASD ou as setas para andar e E para interagir.</p>
      <div className="room-stage" ref={mount} tabIndex={0} role="region" aria-label="Mapa da Estação Aurora"
        aria-describedby="room-controls" onKeyDown={handleKey} onPointerDown={event => event.currentTarget.focus()} />
      <p className="room-prompt" role="status">
        {!ready ? 'Carregando a sala…' : nearby && canAct ? 'E · Interagir com ' + nearby.name : ''}
      </p>
    </section>
  )
}
