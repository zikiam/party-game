import type { Player } from '../lib/types'

/**
 * Ludo simplificado para 2 a 4 jogadores (os demais assistem).
 * Cada peão tem um progresso: -1 = base, 0 = casa de saída,
 * 0–50 = trilha comum, 51–55 = reta final da sua cor, 56 = chegou.
 * Tirar 6 sai da base e dá turno extra; cair em casa comum ocupada
 * captura o(s) adversário(s) de volta para a base; casas seguras
 * (saídas e estrelas) protegem. A chegada exige o número exato no
 * dado: se tirar mais do que falta, aquele peão não anda (e, sem
 * outro peão válido, passa a vez). Vence quem levar os 4 ao fim.
 */

export const LUDO_COLORS = [
  { id: 'vermelho', name: 'Vermelho', hex: '#e5484d', offset: 0 },
  { id: 'verde', name: 'Verde', hex: '#30a46c', offset: 13 },
  { id: 'amarelo', name: 'Amarelo', hex: '#f5b301', offset: 26 },
  { id: 'azul', name: 'Azul', hex: '#3e7bfa', offset: 39 },
] as const

export const TRACK_LENGTH = 52
export const HOME_PROGRESS = 56
export const POINTS_WIN = 100

/** Casas seguras da trilha comum (saídas + estrelas), em índice global. */
export const SAFE_CELLS = new Set([0, 8, 13, 21, 26, 34, 39, 47])

export interface LudoState {
  game: 'ludo'
  round: number
  phase: 'playing' | 'round-over'
  /** IDs dos jogadores (2 a 4), na ordem das cores. */
  playerIds: string[]
  /** Progresso dos 4 peões de cada jogador. */
  pawns: Record<string, number[]>
  currentPlayerId: string
  starterId: string
  /** Valor do dado aguardando escolha de peão; null = ainda não rolou. */
  dice: number | null
  /** Quantos dados já foram rolados (para animar o dado na TV). */
  rollCount: number
  /**
   * Sem jogada válida: o dado fica visível por 2 segundos e só então
   * a vez passa (a TV agenda a passagem para este instante).
   */
  autoPassAt: number | null
  scores: Record<string, number>
  winnerId: string | null
  lastMessage: string
}

export function colorIndexOf(state: LudoState, playerId: string): number {
  return state.playerIds.indexOf(playerId)
}

/** Índice global na trilha comum, ou null fora dela (base/reta final/fim). */
export function globalCell(colorIndex: number, progress: number): number | null {
  if (progress < 0 || progress > 50) return null
  return (LUDO_COLORS[colorIndex].offset + progress) % TRACK_LENGTH
}

export function createLudoMatch(options: {
  round: number
  players: Player[]
  scores: Record<string, number>
  starterId: string | null
}): LudoState | null {
  const players = options.players.slice(0, 4)
  if (players.length < 2) return null
  const starter =
    players.find((p) => p.id === options.starterId) ?? players[0]
  return {
    game: 'ludo',
    round: options.round,
    phase: 'playing',
    playerIds: players.map((p) => p.id),
    pawns: Object.fromEntries(players.map((p) => [p.id, [-1, -1, -1, -1]])),
    currentPlayerId: starter.id,
    starterId: starter.id,
    dice: null,
    rollCount: 0,
    autoPassAt: null,
    scores: { ...options.scores },
    winnerId: null,
    lastMessage: `Partida ${options.round}! 🎲 ${starter.name} começa — tire 6 para sair da base.`,
  }
}

/** Índices dos peões que podem se mover com o dado atual. */
export function validMoves(state: LudoState, playerId: string): number[] {
  if (state.phase !== 'playing' || state.dice === null) return []
  if (state.currentPlayerId !== playerId) return []
  const dice = state.dice
  return state.pawns[playerId]
    .map((progress, pawn) => ({ progress, pawn }))
    .filter(({ progress }) => {
      if (progress >= HOME_PROGRESS) return false
      if (progress === -1) return dice === 6
      // Chegada só com o número exato: dado maior que o que falta
      // não move este peão.
      return progress + dice <= HOME_PROGRESS
    })
    .map(({ pawn }) => pawn)
}

export function applyRoll(
  state: LudoState,
  playerId: string,
  players: Player[],
  diceValue?: number,
): LudoState | null {
  if (state.phase !== 'playing' || state.dice !== null) return null
  if (state.currentPlayerId !== playerId) return null
  const dice = diceValue ?? 1 + Math.floor(Math.random() * 6)
  const player = players.find((p) => p.id === playerId)
  const rolled: LudoState = {
    ...state,
    dice,
    rollCount: state.rollCount + 1,
    lastMessage: `🎲 ${player?.name ?? 'Jogador'} tirou ${dice}!`,
  }
  if (validMoves(rolled, playerId).length === 0) {
    // Sem nenhum peão para andar: mostra o dado por 2 segundos e só
    // então a vez passa automaticamente (applyPass pela TV).
    return {
      ...rolled,
      autoPassAt: Date.now() + 2000,
      lastMessage: `🎲 ${player?.name ?? 'Jogador'} tirou ${dice} — sem jogada válida, a vez vai passar…`,
    }
  }
  return rolled
}

function nextPlayerId(state: LudoState, fromId: string): string {
  const index = state.playerIds.indexOf(fromId)
  return state.playerIds[(index + 1) % state.playerIds.length]
}

export function applyPass(
  state: LudoState,
  playerId: string,
  players: Player[],
): LudoState | null {
  if (state.phase !== 'playing' || state.dice === null) return null
  if (state.currentPlayerId !== playerId) return null
  if (validMoves(state, playerId).length > 0) return null
  const nextId = nextPlayerId(state, playerId)
  const next = players.find((p) => p.id === nextId)
  return {
    ...state,
    dice: null,
    autoPassAt: null,
    currentPlayerId: nextId,
    lastMessage: `🎲 ${players.find((p) => p.id === playerId)?.name ?? 'Jogador'} tirou ${state.dice} — sem jogada válida, a vez passou para ${next?.name ?? ''}.`,
  }
}

export function applyMove(
  state: LudoState,
  playerId: string,
  pawn: number,
  players: Player[],
): LudoState | null {
  if (!validMoves(state, playerId).includes(pawn)) return null
  const dice = state.dice!
  const colorIndex = colorIndexOf(state, playerId)
  const player = players.find((p) => p.id === playerId)
  const from = state.pawns[playerId][pawn]
  const to = from === -1 ? 0 : from + dice

  const pawns: Record<string, number[]> = Object.fromEntries(
    Object.entries(state.pawns).map(([id, list]) => [id, [...list]]),
  )
  pawns[playerId][pawn] = to

  // Captura: casa comum, não segura, com peão adversário.
  const capturedNames: string[] = []
  const landing = globalCell(colorIndex, to)
  if (landing !== null && !SAFE_CELLS.has(landing)) {
    for (const opponentId of state.playerIds) {
      if (opponentId === playerId) continue
      const opponentColor = colorIndexOf(state, opponentId)
      pawns[opponentId] = pawns[opponentId].map((progress) => {
        if (globalCell(opponentColor, progress) === landing) {
          const opponent = players.find((p) => p.id === opponentId)
          if (opponent && !capturedNames.includes(opponent.name)) {
            capturedNames.push(opponent.name)
          }
          return -1
        }
        return progress
      })
    }
  }

  const won = pawns[playerId].every((progress) => progress >= HOME_PROGRESS)
  if (won) {
    return {
      ...state,
      pawns,
      dice: null,
      phase: 'round-over',
      winnerId: playerId,
      scores: {
        ...state.scores,
        [playerId]: (state.scores[playerId] ?? 0) + POINTS_WIN,
      },
      lastMessage: `🏆 ${player?.name ?? 'Jogador'} levou os 4 peões ao fim e venceu! +${POINTS_WIN} pontos.`,
    }
  }

  // Joga de novo ao tirar 6, ao capturar um peão adversário
  // e ao levar um peão até o fim.
  const captured = capturedNames.length > 0
  const finishedPawn = to >= HOME_PROGRESS
  const extraTurn = dice === 6 || captured || finishedPawn
  const nextId = extraTurn ? playerId : nextPlayerId(state, playerId)
  const next = players.find((p) => p.id === nextId)

  let action: string
  if (from === -1) action = `saiu da base com o peão ${pawn + 1}`
  else if (to >= HOME_PROGRESS) action = `levou o peão ${pawn + 1} ao fim 🏁`
  else if (to >= 51) action = `entrou na reta final com o peão ${pawn + 1}`
  else action = `avançou o peão ${pawn + 1}`
  if (capturedNames.length > 0) {
    action += ` e capturou ${capturedNames.join(', ')} de volta para a base 💥`
  }

  return {
    ...state,
    pawns,
    dice: null,
    currentPlayerId: nextId,
    lastMessage: extraTurn
      ? `${player?.name ?? 'Jogador'} ${action} e joga de novo! ${
          dice === 6 ? '🎲' : captured ? '💥' : '🏁'
        }`
      : `${player?.name ?? 'Jogador'} ${action}. Vez de ${next?.name ?? ''}.`,
  }
}

export function isLudoState(value: unknown): value is LudoState {
  return (
    typeof value === 'object' &&
    value !== null &&
    (value as { game?: unknown }).game === 'ludo'
  )
}
