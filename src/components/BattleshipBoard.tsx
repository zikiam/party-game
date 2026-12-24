import { Fragment } from 'react'
import { BOARD_SIZE, cellLabel, type ShotResult } from '../game/battleship'

interface Props {
  /** Tiros recebidos neste tabuleiro. */
  shots: Record<number, ShotResult>
  /** Casas com navio visíveis (meu mapa ou revelação final). */
  shipCells?: number[]
  /** Último tiro dado neste tabuleiro, para destacar. */
  lastShotCell?: number | null
  disabled?: boolean
  onCellClick?: (cell: number) => void
  compact?: boolean
}

export default function BattleshipBoard({
  shots,
  shipCells = [],
  lastShotCell = null,
  disabled = true,
  onCellClick,
  compact = false,
}: Props) {
  const ships = new Set(shipCells)
  return (
    <div
      className={`battleship-board ${compact ? 'battleship-board-compact' : ''}`}
      role="grid"
      aria-label="Tabuleiro 8 por 8"
    >
      <span className="bs-corner" />
      {Array.from({ length: BOARD_SIZE }, (_, col) => (
        <span key={`col-${col}`} className="bs-axis">
          {col + 1}
        </span>
      ))}
      {Array.from({ length: BOARD_SIZE }, (_, row) => (
        <Fragment key={`row-${row}`}>
          <span className="bs-axis">
            {'ABCDEFGH'[row]}
          </span>
          {Array.from({ length: BOARD_SIZE }, (_, col) => {
            const cell = row * BOARD_SIZE + col
            const shot = shots[cell]
            const hasShip = ships.has(cell)
            const content =
              shot === 'hit' ? '🔥' : shot === 'miss' ? '💧' : hasShip ? '🚢' : '·'
            const className = [
              'bs-cell',
              shot === 'hit' ? 'bs-hit' : '',
              shot === 'miss' ? 'bs-miss' : '',
              !shot && hasShip ? 'bs-ship' : '',
              cell === lastShotCell ? 'bs-last' : '',
            ].join(' ')
            return onCellClick ? (
              <button
                key={cell}
                type="button"
                className={className}
                disabled={disabled || Boolean(shot)}
                onClick={() => onCellClick(cell)}
                aria-label={`Atirar em ${cellLabel(cell)}${shot ? ' (já atacada)' : ''}`}
              >
                {content}
              </button>
            ) : (
              <span key={cell} className={className} aria-label={cellLabel(cell)}>
                {content}
              </span>
            )
          })}
        </Fragment>
      ))}
    </div>
  )
}
