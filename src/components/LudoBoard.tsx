import {
  globalCell,
  HOME_PROGRESS,
  LUDO_COLORS,
  SAFE_CELLS,
  type LudoState,
} from '../game/ludo'
import type { Player } from '../lib/types'

/** Coordenadas (linha, coluna) das 52 casas da trilha, grade 15x15. */
const TRACK: [number, number][] = [
  [6, 1], [6, 2], [6, 3], [6, 4], [6, 5],
  [5, 6], [4, 6], [3, 6], [2, 6], [1, 6], [0, 6],
  [0, 7],
  [0, 8], [1, 8], [2, 8], [3, 8], [4, 8], [5, 8],
  [6, 9], [6, 10], [6, 11], [6, 12], [6, 13], [6, 14],
  [7, 14],
  [8, 14], [8, 13], [8, 12], [8, 11], [8, 10], [8, 9],
  [9, 8], [10, 8], [11, 8], [12, 8], [13, 8], [14, 8],
  [14, 7],
  [14, 6], [13, 6], [12, 6], [11, 6], [10, 6], [9, 6],
  [8, 5], [8, 4], [8, 3], [8, 2], [8, 1], [8, 0],
  [7, 0],
  [6, 0],
]

/** Reta final de cada cor (progresso 51–55). */
const HOME_COLUMNS: [number, number][][] = [
  [[7, 1], [7, 2], [7, 3], [7, 4], [7, 5]],
  [[1, 7], [2, 7], [3, 7], [4, 7], [5, 7]],
  [[7, 13], [7, 12], [7, 11], [7, 10], [7, 9]],
  [[13, 7], [12, 7], [11, 7], [10, 7], [9, 7]],
]

/** Canto superior esquerdo da base 6x6 de cada cor. */
const BASE_CORNERS: [number, number][] = [
  [0, 0],
  [0, 9],
  [9, 9],
  [9, 0],
]

const CELL = 10

function pawnCoord(
  colorIndex: number,
  pawn: number,
  progress: number,
): [number, number] {
  if (progress === -1) {
    const [baseRow, baseCol] = BASE_CORNERS[colorIndex]
    const spots: [number, number][] = [
      [1.5, 1.5],
      [1.5, 3.5],
      [3.5, 1.5],
      [3.5, 3.5],
    ]
    const [r, c] = spots[pawn]
    return [baseRow + r, baseCol + c]
  }
  if (progress >= HOME_PROGRESS) {
    // Triângulo central da cor, com os 4 peões em volta do centro.
    const centers: [number, number][] = [
      [7.5, 6.7],
      [6.7, 7.5],
      [7.5, 8.3],
      [8.3, 7.5],
    ]
    const [r, c] = centers[colorIndex]
    const offsets: [number, number][] = [
      [-0.28, -0.28],
      [-0.28, 0.28],
      [0.28, -0.28],
      [0.28, 0.28],
    ]
    const [dr, dc] = offsets[pawn]
    return [r + dr, c + dc]
  }
  if (progress >= 51) {
    const [r, c] = HOME_COLUMNS[colorIndex][progress - 51]
    return [r + 0.5, c + 0.5]
  }
  const global = globalCell(colorIndex, progress)!
  const [r, c] = TRACK[global]
  return [r + 0.5, c + 0.5]
}

interface Props {
  game: LudoState
  players: Player[]
}

export default function LudoBoard({ game, players }: Props) {
  // Agrupa peões na mesma casa para desenhar lado a lado, sem esconder.
  const placed = game.playerIds.flatMap((playerId, colorIndex) =>
    game.pawns[playerId].map((progress, pawn) => ({
      playerId,
      colorIndex,
      pawn,
      progress,
      coord: pawnCoord(colorIndex, pawn, progress),
    })),
  )
  const groups = new Map<string, number>()
  for (const item of placed) {
    const key = item.coord.join(',')
    groups.set(key, (groups.get(key) ?? 0) + 1)
  }
  const seen = new Map<string, number>()

  return (
    <svg
      className="ludo-board"
      viewBox="0 0 150 150"
      role="img"
      aria-label="Tabuleiro de Ludo"
    >
      <rect x={0} y={0} width={150} height={150} rx={4} fill="#fdf6e3" />

      {/* Bases */}
      {LUDO_COLORS.map((color, colorIndex) => {
        const [baseRow, baseCol] = BASE_CORNERS[colorIndex]
        const owner = players.find(
          (p) => p.id === game.playerIds[colorIndex],
        )
        return (
          <g key={color.id}>
            <rect
              x={baseCol * CELL}
              y={baseRow * CELL}
              width={6 * CELL}
              height={6 * CELL}
              fill={color.hex}
              opacity={owner ? 1 : 0.35}
            />
            <rect
              x={(baseCol + 1) * CELL}
              y={(baseRow + 1) * CELL}
              width={4 * CELL}
              height={4 * CELL}
              rx={4}
              fill="#ffffff"
            />
            {[0, 1, 2, 3].map((pawn) => {
              const [r, c] = pawnCoord(colorIndex, pawn, -1)
              return (
                <circle
                  key={pawn}
                  cx={c * CELL}
                  cy={r * CELL}
                  r={4.6}
                  fill="none"
                  stroke={color.hex}
                  strokeWidth={1.2}
                />
              )
            })}
            {owner && (
              <text
                x={(baseCol + 3) * CELL}
                y={(baseRow + 0.72) * CELL}
                textAnchor="middle"
                fontSize={5.2}
                fontWeight={800}
                fill="#ffffff"
              >
                {owner.avatar} {owner.name}
              </text>
            )}
          </g>
        )
      })}

      {/* Trilha comum */}
      {TRACK.map(([r, c], index) => {
        const startColor = LUDO_COLORS.find((color) => color.offset === index)
        return (
          <g key={index}>
            <rect
              x={c * CELL}
              y={r * CELL}
              width={CELL}
              height={CELL}
              fill={startColor ? startColor.hex : '#ffffff'}
              stroke="#cbbf9f"
              strokeWidth={0.5}
            />
            {SAFE_CELLS.has(index) && (
              <text
                x={(c + 0.5) * CELL}
                y={(r + 0.68) * CELL}
                textAnchor="middle"
                fontSize={6}
                fill={startColor ? '#ffffff' : '#b8a86b'}
              >
                ★
              </text>
            )}
          </g>
        )
      })}

      {/* Retas finais */}
      {HOME_COLUMNS.map((column, colorIndex) =>
        column.map(([r, c], i) => (
          <rect
            key={`${colorIndex}-${i}`}
            x={c * CELL}
            y={r * CELL}
            width={CELL}
            height={CELL}
            fill={LUDO_COLORS[colorIndex].hex}
            opacity={0.55}
            stroke="#cbbf9f"
            strokeWidth={0.5}
          />
        )),
      )}

      {/* Centro */}
      <polygon points="60,60 90,60 75,75" fill={LUDO_COLORS[1].hex} />
      <polygon points="90,60 90,90 75,75" fill={LUDO_COLORS[2].hex} />
      <polygon points="90,90 60,90 75,75" fill={LUDO_COLORS[3].hex} />
      <polygon points="60,90 60,60 75,75" fill={LUDO_COLORS[0].hex} />

      {/* Peões */}
      {placed.map((item) => {
        const key = item.coord.join(',')
        const total = groups.get(key) ?? 1
        const order = seen.get(key) ?? 0
        seen.set(key, order + 1)
        const spread = total > 1 ? (order - (total - 1) / 2) * 3.4 : 0
        const [r, c] = item.coord
        const isCurrent =
          game.phase === 'playing' && game.currentPlayerId === item.playerId
        return (
          <g
            key={`${item.playerId}-${item.pawn}`}
            className="ludo-pawn"
            style={{
              transform: `translate(${c * CELL + spread}px, ${r * CELL + (total > 2 ? (order % 2) * 2 - 1 : 0)}px)`,
            }}
          >
            <circle
              r={total > 1 ? 3.1 : 3.9}
              fill={LUDO_COLORS[item.colorIndex].hex}
              stroke={isCurrent ? '#2a0e2e' : '#ffffff'}
              strokeWidth={isCurrent ? 1.4 : 1.1}
            />
            <text
              y={1.5}
              textAnchor="middle"
              fontSize={4.4}
              fontWeight={800}
              fill="#ffffff"
            >
              {item.pawn + 1}
            </text>
          </g>
        )
      })}
    </svg>
  )
}
