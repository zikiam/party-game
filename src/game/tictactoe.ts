import type { Player } from '../lib/types'

/**
 * Jogo da Velha — lógica pura, executada na TV (autoridade do jogo).
 * Os dois primeiros jogadores da sala são X e O; os demais assistem.
 */

export const POINTS_WIN = 100
export const POINTS_DRAW = 30

export type Mark = 'X' | 'O'
export type Cell = Mark | null

const WIN_LINES = [
  [0, 1, 2],
  [3, 4, 5],
  [6, 7, 8],
  [0, 3, 6],
  [1, 4, 7],
  [2, 5, 8],
  [0, 4, 8],
  [2, 4, 6],
]

export interface TicTacToeState {
  game: 'velha'
  round: number
  phase: 'playing' | 'round-over'
  board: Cell[]
  /** IDs dos jogadores de cada símbolo. */
  marks: Record<Mark, string>
  currentPlayerId: string
  starterId: string
  scores: Record<string, number>
  winnerId: string | null
  winningLine: number[] | null
  draw: boolean
  lastMessage: string
}

/** O estado da Velha não tem segredo: o mesmo objeto vai para os celulares. */
export type TicTacToePublicState = TicTacToeState

export function isTicTacToePublicState(
  value: unknown,
): value is TicTacToePublicState {
  return (
    typeof value === 'object' &&
    value !== null &&
    (value as { game?: string }).game === 'velha'
  )
}

export function createMatch(options: {
  round: number
  players: Player[]
  scores: Record<string, number>
  starterId: string | null
}): TicTacToeState | null {
  const [first, second] = options.players
  if (!first || !second) return null
  const starter =
    options.starterId === second.id ? second : first
  return {
    game: 'velha',
    round: options.round,
    phase: 'playing',
    board: Array<Cell>(9).fill(null),
    marks: { X: first.id, O: second.id },
    currentPlayerId: starter.id,
    starterId: starter.id,
    scores: { ...options.scores },
    winnerId: null,
    winningLine: null,
    draw: false,
    lastMessage: `Partida ${options.round}! ${first.avatar} ${first.name} é o X, ${second.avatar} ${second.name} é o O. Vez de ${starter.name}.`,
  }
}

function findWinningLine(board: Cell[]): number[] | null {
  for (const line of WIN_LINES) {
    const [a, b, c] = line
    if (board[a] && board[a] === board[b] && board[a] === board[c]) return line
  }
  return null
}

/**
 * Aplica uma jogada. Retorna o novo estado, ou null se deve ser ignorada
 * (não é a vez, casa ocupada, espectador, partida encerrada).
 */
export function applyMove(
  state: TicTacToeState,
  playerId: string,
  cell: number,
  players: Player[],
): TicTacToeState | null {
  if (state.phase !== 'playing') return null
  if (state.currentPlayerId !== playerId) return null
  if (!Number.isInteger(cell) || cell < 0 || cell > 8) return null
  if (state.board[cell]) return null

  const mark: Mark = state.marks.X === playerId ? 'X' : 'O'
  if (state.marks[mark] !== playerId) return null

  const board = [...state.board]
  board[cell] = mark
  const scores = { ...state.scores }
  const player = players.find((p) => p.id === playerId)
  const opponentId = mark === 'X' ? state.marks.O : state.marks.X
  const opponent = players.find((p) => p.id === opponentId)

  const winningLine = findWinningLine(board)
  if (winningLine) {
    scores[playerId] = (scores[playerId] ?? 0) + POINTS_WIN
    return {
      ...state,
      board,
      scores,
      phase: 'round-over',
      winnerId: playerId,
      winningLine,
      draw: false,
      lastMessage: `${player?.name ?? 'Jogador'} (${mark}) venceu a partida! +${POINTS_WIN} pontos. 🏆`,
    }
  }

  if (board.every(Boolean)) {
    scores[state.marks.X] = (scores[state.marks.X] ?? 0) + POINTS_DRAW
    scores[state.marks.O] = (scores[state.marks.O] ?? 0) + POINTS_DRAW
    return {
      ...state,
      board,
      scores,
      phase: 'round-over',
      winnerId: null,
      winningLine: null,
      draw: true,
      lastMessage: `Deu velha! Empate — +${POINTS_DRAW} pontos para cada um. 🤝`,
    }
  }

  return {
    ...state,
    board,
    scores,
    currentPlayerId: opponentId,
    lastMessage: opponent
      ? `${player?.name ?? 'Jogador'} jogou ${mark}. Vez de ${opponent.name}.`
      : state.lastMessage,
  }
}
