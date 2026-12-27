import { LADDERS, SNAKES } from '../game/serpentes'
import type { Player } from '../lib/types'

interface Props {
  players: Player[]
  positions: Record<string, number>
  currentPlayerId: string
}

interface Point {
  x: number
  y: number
}

/**
 * Centro da casa (1-100) no caminho sinuoso: 10 fileiras onduladas,
 * ida numa fileira e volta na seguinte, como no tabuleiro clássico
 * de cobras e escadas. viewBox 0 0 1000 780.
 */
function cellCenter(position: number): Point {
  const index = position - 1
  const rowFromBottom = Math.floor(index / 10)
  const colInRow = index % 10
  const col = rowFromBottom % 2 === 0 ? colInRow : 9 - colInRow
  const x = 78 + col * 93.8
  const wave =
    Math.sin((colInRow / 9) * Math.PI) * (rowFromBottom % 2 === 0 ? -11 : 11)
  const y = 712 - rowFromBottom * 71 + wave
  return { x, y }
}

/** Curva suave passando por todos os centros das casas (Catmull-Rom). */
function smoothPath(points: Point[]): string {
  if (points.length < 2) return ''
  let d = `M ${points[0].x} ${points[0].y}`
  for (let i = 0; i < points.length - 1; i += 1) {
    const p0 = points[Math.max(0, i - 1)]
    const p1 = points[i]
    const p2 = points[i + 1]
    const p3 = points[Math.min(points.length - 1, i + 2)]
    const c1x = p1.x + (p2.x - p0.x) / 6
    const c1y = p1.y + (p2.y - p0.y) / 6
    const c2x = p2.x - (p3.x - p1.x) / 6
    const c2y = p2.y - (p3.y - p1.y) / 6
    d += ` C ${c1x} ${c1y}, ${c2x} ${c2y}, ${p2.x} ${p2.y}`
  }
  return d
}

const SNAKE_COLORS = [
  '#e5484d',
  '#37b24d',
  '#f08c00',
  '#e8c832',
  '#9b5de5',
  '#00a8a8',
  '#f06595',
]

function Ladder({ from, to }: { from: number; to: number }) {
  const a = cellCenter(from)
  const b = cellCenter(to)
  const dx = b.x - a.x
  const dy = b.y - a.y
  const len = Math.hypot(dx, dy) || 1
  const px = (-dy / len) * 13
  const py = (dx / len) * 13
  const rungs = Math.max(3, Math.round(len / 34))
  return (
    <g className="serpentes-ladder">
      <line x1={a.x - px} y1={a.y - py} x2={b.x - px} y2={b.y - py} />
      <line x1={a.x + px} y1={a.y + py} x2={b.x + px} y2={b.y + py} />
      {Array.from({ length: rungs }, (_, i) => {
        const t = (i + 1) / (rungs + 1)
        const cx = a.x + dx * t
        const cy = a.y + dy * t
        return (
          <line key={t} x1={cx - px} y1={cy - py} x2={cx + px} y2={cy + py} />
        )
      })}
    </g>
  )
}

function Snake({
  from,
  to,
  color,
}: {
  from: number
  to: number
  color: string
}) {
  const head = cellCenter(from)
  const tail = cellCenter(to)
  const dx = tail.x - head.x
  const dy = tail.y - head.y
  const len = Math.hypot(dx, dy) || 1
  const bend = Math.min(90, len * 0.38)
  const px = (-dy / len) * bend
  const py = (dx / len) * bend
  const c1 = { x: head.x + dx * 0.3 + px, y: head.y + dy * 0.3 + py }
  const c2 = { x: head.x + dx * 0.7 - px, y: head.y + dy * 0.7 - py }
  const angle = (Math.atan2(dy, dx) * 180) / Math.PI
  return (
    <g className="serpentes-snake">
      <path
        d={`M ${head.x} ${head.y} C ${c1.x} ${c1.y}, ${c2.x} ${c2.y}, ${tail.x} ${tail.y}`}
        stroke={color}
      />
      <g transform={`translate(${head.x} ${head.y}) rotate(${angle})`}>
        <ellipse rx={21} ry={15} fill={color} />
        <circle cx={7} cy={-6} r={4.6} fill="#ffffff" />
        <circle cx={8.5} cy={-6} r={2.3} fill="#1b1b1b" />
        <circle cx={7} cy={6} r={4.6} fill="#ffffff" />
        <circle cx={8.5} cy={6} r={2.3} fill="#1b1b1b" />
        <path
          d="M 20 0 L 32 0 M 32 0 L 37 -5 M 32 0 L 37 5"
          stroke="#e5484d"
          strokeWidth={3}
          fill="none"
          strokeLinecap="round"
        />
      </g>
    </g>
  )
}

export default function SerpentesBoard({
  players,
  positions,
  currentPlayerId,
}: Props) {
  const cells = Array.from({ length: 100 }, (_, i) => i + 1)
  const centers = cells.map(cellCenter)
  const pathD = smoothPath(centers)
  const byPosition = new Map<number, Player[]>()
  for (const player of players) {
    const pos = positions[player.id] ?? 1
    byPosition.set(pos, [...(byPosition.get(pos) ?? []), player])
  }

  return (
    <svg
      className="serpentes-board"
      viewBox="0 0 1000 780"
      role="img"
      aria-label="Tabuleiro de Escadas e Serpentes"
    >
      <path d={pathD} className="serpentes-path-border" />
      <path d={pathD} className="serpentes-path" />

      {cells.slice(0, 99).map((position) => {
        const a = centers[position - 1]
        const b = centers[position]
        const mx = (a.x + b.x) / 2
        const my = (a.y + b.y) / 2
        const dx = b.x - a.x
        const dy = b.y - a.y
        const len = Math.hypot(dx, dy) || 1
        const px = (-dy / len) * 26
        const py = (dx / len) * 26
        return (
          <line
            key={`div-${position}`}
            x1={mx - px}
            y1={my - py}
            x2={mx + px}
            y2={my + py}
            className="serpentes-divider"
          />
        )
      })}

      {cells.map((position) => {
        const { x, y } = centers[position - 1]
        const rowFromBottom = Math.floor((position - 1) / 10)
        const goingRight = rowFromBottom % 2 === 0
        return (
          <g key={position}>
            <text x={x} y={y - 13} className="serpentes-cell-number">
              {position}
            </text>
            {position % 10 === 5 && (
              <text
                x={x}
                y={y + 17}
                className="serpentes-arrow"
                transform={
                  goingRight ? undefined : `rotate(180 ${x} ${y + 11})`
                }
              >
                ➜
              </text>
            )}
          </g>
        )
      })}

      <g>
        <circle
          cx={centers[0].x}
          cy={centers[0].y}
          r={30}
          className="serpentes-start"
        />
        <text
          x={centers[0].x}
          y={centers[0].y + 8}
          className="serpentes-start-icon"
        >
          ▶
        </text>
        <circle
          cx={centers[99].x}
          cy={centers[99].y}
          r={30}
          className="serpentes-finish"
        />
        <text
          x={centers[99].x}
          y={centers[99].y + 11}
          className="serpentes-finish-icon"
        >
          🏁
        </text>
      </g>

      {Object.entries(LADDERS).map(([from, to]) => (
        <Ladder key={`ladder-${from}`} from={Number(from)} to={to} />
      ))}
      {Object.entries(SNAKES).map(([from, to], i) => (
        <Snake
          key={`snake-${from}`}
          from={Number(from)}
          to={to}
          color={SNAKE_COLORS[i % SNAKE_COLORS.length]}
        />
      ))}

      {players.map((player) => {
        const pos = positions[player.id] ?? 1
        const { x, y } = cellCenter(pos)
        const group = byPosition.get(pos) ?? [player]
        const idx = group.indexOf(player)
        const offsets: [number, number][] =
          group.length === 1
            ? [[0, 0]]
            : group.length === 2
              ? [
                  [-19, 0],
                  [19, 0],
                ]
              : [
                  [-19, -15],
                  [19, -15],
                  [-19, 17],
                  [19, 17],
                  [0, 1],
                  [0, -30],
                ]
        const [offsetX, offsetY] = offsets[idx] ?? [0, 0]
        const isCurrent = player.id === currentPlayerId
        return (
          <g
            key={player.id}
            className="serpentes-pawn"
            style={{
              transform: `translate(${x + offsetX}px, ${y + offsetY}px)`,
            }}
          >
            {isCurrent && <circle r={31} className="serpentes-pawn-halo" />}
            <circle
              r={25}
              fill="#ffffff"
              stroke={player.color}
              strokeWidth={isCurrent ? 7 : 5}
            />
            <text y={11} className="serpentes-pawn-avatar">
              {player.avatar}
            </text>
          </g>
        )
      })}
    </svg>
  )
}
