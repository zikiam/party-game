import type { Player } from '../lib/types'

/**
 * Batalha Naval — lógica pura, executada na TV (autoridade do jogo).
 * Tabuleiro 8x8 (linhas A–H, colunas 1–8), 5 navios por jogador
 * (tamanhos 4, 3, 2, 2 e 1 = 12 partes), posicionados automaticamente
 * ao acaso, sem sobreposição. Só os 2 primeiros da sala jogam.
 * Acertou: continua atirando. Errou: passa a vez.
 * O estado público mostra apenas os tiros; cada jogador recebe os
 * próprios navios numa mensagem separada (myShips) e os navios do
 * adversário só são revelados no fim da partida.
 */

export const BOARD_SIZE = 8
export const SHIP_SIZES = [4, 3, 2, 2, 1]
export const TOTAL_PARTS = SHIP_SIZES.reduce((sum, size) => sum + size, 0)
export const POINTS_WIN = 100

export type ShotResult = 'hit' | 'miss'

export interface Ship {
  size: number
  cells: number[]
  hits: number[]
}

export interface PlayerBoard {
  ships: Ship[]
  /** Tiros recebidos neste tabuleiro: índice da casa -> resultado. */
  incomingShots: Record<number, ShotResult>
}

/** Estado interno da TV — conhece todos os navios. Nunca sai da TV. */
export interface BattleshipState {
  game: 'batalha'
  round: number
  phase: 'playing' | 'round-over'
  /** IDs dos 2 duelistas, na ordem de entrada. */
  duelists: [string, string]
  boards: Record<string, PlayerBoard>
  currentPlayerId: string
  starterId: string
  scores: Record<string, number>
  winnerId: string | null
  lastMessage: string
  /** Último tiro, para destacar na tela. */
  lastShot: { playerId: string; cell: number; result: ShotResult } | null
}

export interface BattleshipPublicState {
  game: 'batalha'
  round: number
  phase: 'playing' | 'round-over'
  duelists: [string, string]
  /** Tiros recebidos em cada tabuleiro (só acertos e erros, sem navios). */
  shots: Record<string, Record<number, ShotResult>>
  /** Partes de navio ainda intactas de cada jogador (de 12). */
  remainingParts: Record<string, number>
  /** Tamanhos dos navios já afundados de cada jogador. */
  sunkShips: Record<string, number[]>
  currentPlayerId: string
  scores: Record<string, number>
  winnerId: string | null
  lastMessage: string
  lastShot: { playerId: string; cell: number; result: ShotResult } | null
  /** Casas dos MEUS navios — preenchido só na mensagem para o dono. */
  myShips: number[]
  /** Revelação final: casas de todos os navios, só no fim da partida. */
  revealedShips: Record<string, number[]> | null
}

export function cellLabel(cell: number): string {
  const row = Math.floor(cell / BOARD_SIZE)
  const col = cell % BOARD_SIZE
  return `${'ABCDEFGH'[row]}${col + 1}`
}

function remainingParts(board: PlayerBoard): number {
  return board.ships.reduce((sum, ship) => sum + ship.size - ship.hits.length, 0)
}

export function toBattleshipPublicState(
  state: BattleshipState,
  viewerId?: string,
): BattleshipPublicState {
  const over = state.phase === 'round-over'
  const shots: Record<string, Record<number, ShotResult>> = {}
  const remaining: Record<string, number> = {}
  const sunk: Record<string, number[]> = {}
  for (const id of state.duelists) {
    const board = state.boards[id]
    shots[id] = board.incomingShots
    remaining[id] = remainingParts(board)
    sunk[id] = board.ships
      .filter((ship) => ship.hits.length === ship.size)
      .map((ship) => ship.size)
  }
  return {
    game: 'batalha',
    round: state.round,
    phase: state.phase,
    duelists: state.duelists,
    shots,
    remainingParts: remaining,
    sunkShips: sunk,
    currentPlayerId: state.currentPlayerId,
    scores: state.scores,
    winnerId: state.winnerId,
    lastMessage: state.lastMessage,
    lastShot: state.lastShot,
    myShips:
      viewerId && state.boards[viewerId]
        ? state.boards[viewerId].ships.flatMap((ship) => ship.cells)
        : [],
    revealedShips: over
      ? Object.fromEntries(
          state.duelists.map((id) => [
            id,
            state.boards[id].ships.flatMap((ship) => ship.cells),
          ]),
        )
      : null,
  }
}

export function isBattleshipPublicState(
  value: unknown,
): value is BattleshipPublicState {
  return (
    typeof value === 'object' &&
    value !== null &&
    (value as { game?: string }).game === 'batalha'
  )
}

/** Posiciona a frota ao acaso, sem sobreposição e dentro do tabuleiro. */
function placeFleet(): Ship[] {
  const occupied = new Set<number>()
  const ships: Ship[] = []
  for (const size of SHIP_SIZES) {
    let cells: number[] | null = null
    while (!cells) {
      const horizontal = Math.random() < 0.5
      const row = Math.floor(Math.random() * BOARD_SIZE)
      const col = Math.floor(Math.random() * BOARD_SIZE)
      const candidate: number[] = []
      for (let i = 0; i < size; i++) {
        const r = horizontal ? row : row + i
        const c = horizontal ? col + i : col
        if (r >= BOARD_SIZE || c >= BOARD_SIZE) break
        candidate.push(r * BOARD_SIZE + c)
      }
      if (
        candidate.length === size &&
        candidate.every((cell) => !occupied.has(cell))
      ) {
        cells = candidate
      }
    }
    cells.forEach((cell) => occupied.add(cell))
    ships.push({ size, cells, hits: [] })
  }
  return ships
}

export function createBattleshipMatch(options: {
  round: number
  players: Player[]
  scores: Record<string, number>
  starterId: string | null
}): BattleshipState | null {
  const [first, second] = options.players
  if (!first || !second) return null
  const starter = options.starterId === second.id ? second : first
  return {
    game: 'batalha',
    round: options.round,
    phase: 'playing',
    duelists: [first.id, second.id],
    boards: {
      [first.id]: { ships: placeFleet(), incomingShots: {} },
      [second.id]: { ships: placeFleet(), incomingShots: {} },
    },
    currentPlayerId: starter.id,
    starterId: starter.id,
    scores: { ...options.scores },
    winnerId: null,
    lastMessage: `Partida ${options.round}! ⚓ Frotas posicionadas em segredo. Vez de ${starter.name} atirar.`,
    lastShot: null,
  }
}

/**
 * Aplica um tiro. Retorna o novo estado, ou null se deve ser ignorado
 * (não é a vez, espectador, casa já atacada, partida encerrada).
 * Acerto mantém a vez; erro passa.
 */
export function applyShot(
  state: BattleshipState,
  playerId: string,
  cell: number,
  players: Player[],
): BattleshipState | null {
  if (state.phase !== 'playing') return null
  if (state.currentPlayerId !== playerId) return null
  if (!state.duelists.includes(playerId)) return null
  if (!Number.isInteger(cell) || cell < 0 || cell >= BOARD_SIZE * BOARD_SIZE) {
    return null
  }
  const opponentId = state.duelists.find((id) => id !== playerId)!
  const opponentBoard = state.boards[opponentId]
  if (opponentBoard.incomingShots[cell]) return null

  const shooter = players.find((p) => p.id === playerId)
  const opponent = players.find((p) => p.id === opponentId)
  const ship = opponentBoard.ships.find((s) => s.cells.includes(cell))
  const result: ShotResult = ship ? 'hit' : 'miss'

  const ships = opponentBoard.ships.map((s) =>
    s === ship ? { ...s, hits: [...s.hits, cell] } : s,
  )
  const boards = {
    ...state.boards,
    [opponentId]: {
      ships,
      incomingShots: { ...opponentBoard.incomingShots, [cell]: result },
    },
  }
  const label = cellLabel(cell)
  const base = {
    ...state,
    boards,
    lastShot: { playerId, cell, result },
  }

  if (!ship) {
    return {
      ...base,
      currentPlayerId: opponentId,
      lastMessage: `${shooter?.name ?? 'Jogador'} atirou em ${label}… água! 💧 Vez de ${opponent?.name ?? ''}.`,
    }
  }

  const updatedShip = ships.find((s) => s.cells.includes(cell))!
  const sunk = updatedShip.hits.length === updatedShip.size
  const remaining = remainingParts(boards[opponentId])

  if (remaining === 0) {
    return {
      ...base,
      phase: 'round-over',
      winnerId: playerId,
      scores: {
        ...state.scores,
        [playerId]: (state.scores[playerId] ?? 0) + POINTS_WIN,
      },
      lastMessage: `💥 ${shooter?.name ?? 'Jogador'} afundou o último navio em ${label} e venceu a batalha! +${POINTS_WIN} pontos. 🏆`,
    }
  }

  return {
    ...base,
    lastMessage: sunk
      ? `💥 Navio afundado! ${shooter?.name ?? 'Jogador'} destruiu o navio de tamanho ${updatedShip.size} em ${label}. Restam ${remaining} partes. Atira de novo! 🎯`
      : `🔥 ${shooter?.name ?? 'Jogador'} acertou em ${label}! Restam ${remaining} partes do adversário. Atira de novo! 🎯`,
  }
}
