import { LADDERS, SNAKES } from '../game/serpentes'
import type { Player } from '../lib/types'

interface Props {
  players: Player[]
  positions: Record<string, number>
  currentPlayerId: string
}

/** Centro da casa (1-100) em coordenadas do viewBox 0-100, zigue-zague. */
function cellCenter(position: number): { x: number; y: number } {
  const index = position - 1
  const rowFromBottom = Math.floor(index / 10)
  const colInRow = index % 10
  const col = rowFromBottom % 2 === 0 ? colInRow : 9 - colInRow
  return { x: col * 10 + 5, y: (9 - rowFromBottom) * 10 + 5 }
}

export default function SerpentesBoard({
  players,
  positions,
  currentPlayerId,
}: Props) {
  const cells = Array.from({ length: 100 }, (_, i) => i + 1)
  const byPosition = new Map<number, Player[]>()
  for (const player of players) {
    const pos = positions[player.id] ?? 1
    byPosition.set(pos, [...(byPosition.get(pos) ?? []), player])
  }

  return (
    <svg
      className="serpentes-board"
      viewBox="0 0 100 100"
      role="img"
      aria-label="Tabuleiro de Escadas e Serpentes"
    >
      {cells.map((position) => {
        const { x, y } = cellCenter(position)
        const index = position - 1
        const dark = (Math.floor(index / 10) + (index % 10)) % 2 === 0
        return (
          <g key={position}>
            <rect
              x={x - 5}
              y={y - 5}
              width={10}
              height={10}
              className={dark ? 'serpentes-cell-dark' : 'serpentes-cell-light'}
            />
            <text x={x - 4.4} y={y - 2.2} className="serpentes-cell-number">
              {position}
            </text>
            {position === 1 && (
              <text x={x} y={y + 4.2} className="serpentes-cell-label">
                Início
              </text>
            )}
            {position === 100 && (
              <text x={x} y={y + 4.2} className="serpentes-cell-label">
                Chegada 🏁
              </text>
            )}
          </g>
        )
      })}

      {Object.entries(LADDERS).map(([from, to]) => {
        const a = cellCenter(Number(from))
        const b = cellCenter(to)
        return (
          <g key={`ladder-${from}`} className="serpentes-ladder">
            <line x1={a.x - 1.2} y1={a.y} x2={b.x - 1.2} y2={b.y} />
            <line x1={a.x + 1.2} y1={a.y} x2={b.x + 1.2} y2={b.y} />
            {[0.25, 0.5, 0.75].map((t) => (
              <line
                key={t}
                x1={a.x - 1.2 + (b.x - a.x) * t}
                y1={a.y + (b.y - a.y) * t}
                x2={a.x + 1.2 + (b.x - a.x) * t}
                y2={a.y + (b.y - a.y) * t}
              />
            ))}
            <text x={a.x} y={a.y + 1.6} className="serpentes-icon">🪜</text>
          </g>
        )
      })}

      {Object.entries(SNAKES).map(([from, to]) => {
        const a = cellCenter(Number(from))
        const b = cellCenter(to)
        const midX = (a.x + b.x) / 2 + (a.x < b.x ? 7 : -7)
        const midY = (a.y + b.y) / 2
        return (
          <g key={`snake-${from}`} className="serpentes-snake">
            <path d={`M ${a.x} ${a.y} Q ${midX} ${midY} ${b.x} ${b.y}`} />
            <text x={a.x} y={a.y + 1.8} className="serpentes-icon">🐍</text>
          </g>
        )
      })}

      {players.map((player) => {
        const pos = positions[player.id] ?? 1
        const { x, y } = cellCenter(pos)
        const group = byPosition.get(pos) ?? [player]
        const index = group.indexOf(player)
        const offsetX = (index - (group.length - 1) / 2) * 3.4
        return (
          <g
            key={player.id}
            className="serpentes-pawn"
            style={{ transform: `translate(${x + offsetX}px, ${y + 1.4}px)` }}
          >
            <circle
              r={2.7}
              fill={player.color}
              className={
                player.id === currentPlayerId ? 'serpentes-pawn-current' : ''
              }
            />
            <text y={1.15} className="serpentes-pawn-avatar">
              {player.avatar}
            </text>
          </g>
        )
      })}
    </svg>
  )
}
