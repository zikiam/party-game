import type { Cell } from '../game/tictactoe'

interface Props {
  board: Cell[]
  winningLine: number[] | null
  /** Sem onCellClick o tabuleiro é só exibição (TV e espectadores). */
  onCellClick?: (cell: number) => void
  disabled?: boolean
  large?: boolean
}

export default function TicTacToeBoard({
  board,
  winningLine,
  onCellClick,
  disabled,
  large,
}: Props) {
  return (
    <div className={`ttt-board ${large ? 'ttt-board-large' : ''}`} role="grid" aria-label="Tabuleiro do Jogo da Velha">
      {board.map((cell, index) => {
        const winning = winningLine?.includes(index)
        const clickable = Boolean(onCellClick) && !disabled && !cell
        return (
          <button
            key={index}
            type="button"
            role="gridcell"
            aria-label={cell ? `Casa ${index + 1}: ${cell}` : `Casa ${index + 1} vazia`}
            className={[
              'ttt-cell',
              cell === 'X' ? 'ttt-x' : cell === 'O' ? 'ttt-o' : '',
              winning ? 'ttt-winning' : '',
              clickable ? 'ttt-clickable' : '',
            ].join(' ')}
            disabled={!clickable}
            onClick={() => onCellClick?.(index)}
          >
            {cell ?? ''}
          </button>
        )
      })}
    </div>
  )
}
