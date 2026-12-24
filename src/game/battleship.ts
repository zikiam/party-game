import type { Player } from '../lib/types'

/**
 * Batalha Naval — lógica pura, executada na TV (autoridade do jogo).
 * Tabuleiro 8x8 (linhas A–H, colunas 1–8), 4 navios por jogador, todos
 * de tamanhos diferentes (5, 4, 3 e 2 = 14 partes). Cada jogador recebe
 * os navios numa ordem aleatória e escolhe onde colocar cada um no seu
 * mapa (fase de posicionamento; botão de aleatório para quem quiser).
 * Só os 2 primeiros da sala jogam.
 * Acertou: continua atirando. Errou: passa a vez.
 * O estado público mostra apenas os tiros; cada jogador recebe os
 * próprios navios numa mensagem separada (myShips) e os navios do
 * adversário só são revelados no fim da partida.
 */

export const BOARD_SIZE = 8
export const SHIP_SIZES = [5, 4, 3, 2]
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
  phase: 'placing' | 'playing' | 'round-over'
  /** IDs dos 2 duelistas, na ordem de entrada. */
  duelists: [string, string]
  boards: Record<string, PlayerBoard>
  /** Ordem aleatória em que cada jogador recebeu os navios. */
  fleetOrder: Record<string, number[]>
  /** Quem já confirmou o posicionamento. */
  ready: Record<string, boolean>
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
  phase: 'placing' | 'playing' | 'round-over'
  duelists: [string, string]
  /** Tiros recebidos em cada tabuleiro (só acertos e erros, sem navios). */
  shots: Record<string, Record<number, ShotResult>>
  /** Partes de navio ainda intactas de cada jogador (de 12). */
  remainingParts: Record<string, number>
  /** Tamanhos dos navios já afundados de cada jogador. */
  sunkShips: Record<string, number[]>
  /** Casas dos navios já afundados (para desenhar o navio nos quadrados). */
  sunkCells: Record<string, number[]>
  currentPlayerId: string
  scores: Record<string, number>
  winnerId: string | null
  lastMessage: string
  lastShot: { playerId: string; cell: number; result: ShotResult } | null
  /** Casas dos MEUS navios — preenchido só na mensagem para o dono. */
  myShips: number[]
  /** Meus navios posicionados, por tamanho — só na mensagem para o dono. */
  myPlacedShips: { size: number; cells: number[] }[]
  /** Ordem aleatória dos meus navios — só na mensagem para o dono. */
  myFleetOrder: number[]
  /** Quantos navios cada duelista já posicionou (sem revelar onde). */
  placedCount: Record<string, number>
  /** Quem já confirmou o posicionamento. */
  ready: Record<string, boolean>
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
  const sunkCells: Record<string, number[]> = {}
  for (const id of state.duelists) {
    const board = state.boards[id]
    shots[id] = board.incomingShots
    remaining[id] = remainingParts(board)
    sunk[id] = board.ships
      .filter((ship) => ship.hits.length === ship.size)
      .map((ship) => ship.size)
    sunkCells[id] = board.ships
      .filter((ship) => ship.hits.length === ship.size)
      .flatMap((ship) => ship.cells)
  }
  return {
    game: 'batalha',
    round: state.round,
    phase: state.phase,
    duelists: state.duelists,
    shots,
    remainingParts: remaining,
    sunkShips: sunk,
    sunkCells,
    currentPlayerId: state.currentPlayerId,
    scores: state.scores,
    winnerId: state.winnerId,
    lastMessage: state.lastMessage,
    lastShot: state.lastShot,
    myShips:
      viewerId && state.boards[viewerId]
        ? state.boards[viewerId].ships.flatMap((ship) => ship.cells)
        : [],
    myPlacedShips:
      viewerId && state.boards[viewerId]
        ? state.boards[viewerId].ships.map((ship) => ({
            size: ship.size,
            cells: ship.cells,
          }))
        : [],
    myFleetOrder: viewerId ? (state.fleetOrder[viewerId] ?? []) : [],
    placedCount: Object.fromEntries(
      state.duelists.map((id) => [id, state.boards[id].ships.length]),
    ),
    ready: state.ready,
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
export function randomFleet(): Ship[] {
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
  const shuffledSizes = () => {
    const sizes = [...SHIP_SIZES]
    for (let i = sizes.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1))
      ;[sizes[i], sizes[j]] = [sizes[j], sizes[i]]
    }
    return sizes
  }
  return {
    game: 'batalha',
    round: options.round,
    phase: 'placing',
    duelists: [first.id, second.id],
    boards: {
      [first.id]: { ships: [], incomingShots: {} },
      [second.id]: { ships: [], incomingShots: {} },
    },
    fleetOrder: {
      [first.id]: shuffledSizes(),
      [second.id]: shuffledSizes(),
    },
    ready: { [first.id]: false, [second.id]: false },
    currentPlayerId: starter.id,
    starterId: starter.id,
    scores: { ...options.scores },
    winnerId: null,
    lastMessage: `Partida ${options.round}! ⚓ Cada um posiciona seus 4 navios no celular.`,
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

/** Casas que um navio ocuparia a partir da âncora; null se sair do tabuleiro. */
export function shipCells(
  size: number,
  anchor: number,
  horizontal: boolean,
): number[] | null {
  const row = Math.floor(anchor / BOARD_SIZE)
  const col = anchor % BOARD_SIZE
  const cells: number[] = []
  for (let i = 0; i < size; i++) {
    const r = horizontal ? row : row + i
    const c = horizontal ? col + i : col
    if (r >= BOARD_SIZE || c >= BOARD_SIZE) return null
    cells.push(r * BOARD_SIZE + c)
  }
  return cells
}

function withBoard(
  state: BattleshipState,
  playerId: string,
  ships: Ship[],
): BattleshipState {
  return {
    ...state,
    boards: {
      ...state.boards,
      [playerId]: { ...state.boards[playerId], ships },
    },
  }
}

/**
 * Posiciona (ou move) um navio do jogador na fase de posicionamento.
 * Retorna null se inválido: fora da fase, já confirmado, tamanho que não
 * é da frota, fora do tabuleiro ou sobrepondo outro navio.
 */
export function applyPlacement(
  state: BattleshipState,
  playerId: string,
  size: number,
  anchor: number,
  horizontal: boolean,
): BattleshipState | null {
  if (state.phase !== 'placing' || state.ready[playerId]) return null
  if (!state.duelists.includes(playerId) || !SHIP_SIZES.includes(size)) return null
  const cells = shipCells(size, anchor, horizontal)
  if (!cells) return null
  const others = state.boards[playerId].ships.filter((ship) => ship.size !== size)
  const occupied = new Set(others.flatMap((ship) => ship.cells))
  if (cells.some((cell) => occupied.has(cell))) return null
  return withBoard(state, playerId, [...others, { size, cells, hits: [] }])
}

export function applyRemoveShip(
  state: BattleshipState,
  playerId: string,
  size: number,
): BattleshipState | null {
  if (state.phase !== 'placing' || state.ready[playerId]) return null
  if (!state.duelists.includes(playerId)) return null
  const ships = state.boards[playerId].ships.filter((ship) => ship.size !== size)
  if (ships.length === state.boards[playerId].ships.length) return null
  return withBoard(state, playerId, ships)
}

/** Posiciona a frota inteira ao acaso (botão Aleatório / bot de teste). */
export function applyRandomFleet(
  state: BattleshipState,
  playerId: string,
): BattleshipState | null {
  if (state.phase !== 'placing' || state.ready[playerId]) return null
  if (!state.duelists.includes(playerId)) return null
  return withBoard(state, playerId, randomFleet())
}

export function applyClearFleet(
  state: BattleshipState,
  playerId: string,
): BattleshipState | null {
  if (state.phase !== 'placing' || state.ready[playerId]) return null
  if (!state.duelists.includes(playerId)) return null
  if (state.boards[playerId].ships.length === 0) return null
  return withBoard(state, playerId, [])
}

/**
 * Confirma o posicionamento. Quando os dois confirmam, a batalha começa
 * e quem foi sorteado para começar atira primeiro.
 */
export function applyConfirmFleet(
  state: BattleshipState,
  playerId: string,
  players: Player[],
): BattleshipState | null {
  if (state.phase !== 'placing' || state.ready[playerId]) return null
  if (!state.duelists.includes(playerId)) return null
  if (state.boards[playerId].ships.length !== SHIP_SIZES.length) return null
  const ready = { ...state.ready, [playerId]: true }
  const player = players.find((p) => p.id === playerId)
  if (!state.duelists.every((id) => ready[id])) {
    const opponent = players.find(
      (p) => p.id === state.duelists.find((id) => id !== playerId),
    )
    return {
      ...state,
      ready,
      lastMessage: `✅ ${player?.name ?? 'Jogador'} posicionou a frota! Aguardando ${opponent?.name ?? 'o adversário'}…`,
    }
  }
  const starter = players.find((p) => p.id === state.starterId)
  return {
    ...state,
    ready,
    phase: 'playing',
    currentPlayerId: state.starterId,
    lastMessage: `⚓ Frotas prontas! Vez de ${starter?.name ?? ''} atirar.`,
  }
}
