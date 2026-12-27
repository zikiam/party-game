import type { Player } from '../lib/types'

/**
 * Escadas e Serpentes: tabuleiro 10x10 zigue-zague (1 a 100), 2 a 6
 * jogadores. Dado 1-6, escada sobe, serpente desce, tirar 6 dá turno
 * extra (até 2 bônus seguidos), cair na casa de outro empurra ele 1
 * casa para trás e a chegada na 100 precisa ser exata.
 */

export const LADDERS: Record<number, number> = {
  4: 25, 13: 46, 33: 49, 42: 63, 50: 69, 62: 81, 74: 92,
}

export const SNAKES: Record<number, number> = {
  27: 5, 40: 3, 43: 18, 54: 31, 66: 45, 89: 53, 99: 41,
}

export interface SerpentesEvent {
  seq: number
  kind: 'ladder' | 'snake' | 'push' | 'win' | 'overshoot'
  text: string
}

export interface SerpentesState {
  game: 'serpentes'
  round: number
  phase: 'playing' | 'round-over'
  playerIds: string[]
  positions: Record<string, number>
  currentPlayerId: string
  starterId: string
  lastDice: number | null
  rollSeq: number
  sixStreak: number
  scores: Record<string, number>
  winnerId: string | null
  lastEvent: SerpentesEvent | null
  lastMoveByPlayer: Record<string, string>
  lastMessage: string
}

export function createSerpentesMatch(options: {
  round: number
  players: Player[]
  scores: Record<string, number>
  starterId?: string | null
}): SerpentesState | null {
  const players = options.players.slice(0, 6)
  if (players.length < 2) return null
  const starter =
    players.find((p) => p.id === options.starterId) ?? players[0]
  return {
    game: 'serpentes',
    round: options.round,
    phase: 'playing',
    playerIds: players.map((p) => p.id),
    positions: Object.fromEntries(players.map((p) => [p.id, 1])),
    currentPlayerId: starter.id,
    starterId: starter.id,
    lastDice: null,
    rollSeq: 0,
    sixStreak: 0,
    scores: { ...options.scores },
    winnerId: null,
    lastEvent: null,
    lastMoveByPlayer: {},
    lastMessage: `🐍 Partida ${options.round}! Todos na casa 1 (Início). Vez de ${starter.name} rolar o dado.`,
  }
}

export function applySerpentesRoll(
  state: SerpentesState,
  playerId: string,
  players: Player[],
  dice = 1 + Math.floor(Math.random() * 6),
): SerpentesState | null {
  if (state.phase !== 'playing' || state.currentPlayerId !== playerId) {
    return null
  }
  const player = players.find((p) => p.id === playerId)
  const name = player?.name ?? 'Jogador'
  const from = state.positions[playerId]
  const positions = { ...state.positions }
  const seq = (state.lastEvent?.seq ?? 0) + 1
  let event: SerpentesEvent | null = null
  let message: string
  let to = from + dice

  if (to > 100) {
    to = from
    event = {
      seq,
      kind: 'overshoot',
      text: `🎲 ${name} tirou ${dice}, mas passaria da casa 100 — ficou na ${from}. Precisa do número exato!`,
    }
    message = event.text
  } else {
    message = `🎲 ${name} tirou ${dice}: casa ${from} → ${to}.`
    if (LADDERS[to]) {
      event = {
        seq,
        kind: 'ladder',
        text: `🪜 ${name} subiu a escada da casa ${to} para a ${LADDERS[to]}!`,
      }
      to = LADDERS[to]
      message += ` ${event.text}`
    } else if (SNAKES[to]) {
      event = {
        seq,
        kind: 'snake',
        text: `🐍 ${name} caiu na serpente da casa ${to} e desceu para a ${SNAKES[to]}!`,
      }
      to = SNAKES[to]
      message += ` ${event.text}`
    }
    positions[playerId] = to

    if (to === 100) {
      const scores = {
        ...state.scores,
        [playerId]: (state.scores[playerId] ?? 0) + 100,
      }
      return {
        ...state,
        phase: 'round-over',
        positions,
        lastDice: dice,
        rollSeq: state.rollSeq + 1,
        sixStreak: 0,
        scores,
        winnerId: playerId,
        lastEvent: { seq, kind: 'win', text: `🏆 ${name} chegou à casa 100 e venceu!` },
        lastMoveByPlayer: {
          ...state.lastMoveByPlayer,
          [playerId]: `Tirou ${dice} e chegou à Chegada 🏆`,
        },
        lastMessage: `🏆 ${name} chegou exatamente à casa 100 (Chegada) e venceu! +100 pontos.`,
      }
    }

    // Empurrão: cair na casa de outro jogador empurra ele 1 para trás.
    const pushed = state.playerIds.filter(
      (id) => id !== playerId && positions[id] === to && to > 1,
    )
    for (const id of pushed) {
      positions[id] = Math.max(1, positions[id] - 1)
      const victim = players.find((p) => p.id === id)?.name ?? 'adversário'
      event = {
        seq,
        kind: 'push',
        text: `💥 ${name} caiu na casa de ${victim} e empurrou ele(a) para a casa ${positions[id]}!`,
      }
      message += ` ${event.text}`
    }
  }

  const extraTurn = dice === 6 && state.sixStreak < 2
  const sixStreak = dice === 6 ? state.sixStreak + 1 : 0
  const order = state.playerIds
  const nextId = extraTurn
    ? playerId
    : order[(order.indexOf(playerId) + 1) % order.length]
  const next = players.find((p) => p.id === nextId)
  if (extraTurn) message += ` 🎲 Tirou 6: ${name} joga de novo!`
  else if (dice === 6) message += ' (limite de bônus seguidos atingido)'
  message += extraTurn ? '' : ` Vez de ${next?.name ?? ''}.`

  return {
    ...state,
    positions,
    currentPlayerId: nextId,
    lastDice: dice,
    rollSeq: state.rollSeq + 1,
    sixStreak: extraTurn ? sixStreak : 0,
    lastEvent: event,
    lastMoveByPlayer: {
      ...state.lastMoveByPlayer,
      [playerId]: `Tirou ${dice}: casa ${from} → ${positions[playerId]}`,
    },
    lastMessage: message,
  }
}

export function isSerpentesState(value: unknown): value is SerpentesState {
  return (
    typeof value === 'object' &&
    value !== null &&
    (value as { game?: unknown }).game === 'serpentes'
  )
}
