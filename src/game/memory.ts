import type { Player } from '../lib/types'

/**
 * Jogo da Memória — lógica pura, executada na TV (autoridade do jogo).
 * 36 cartas (18 pares de emojis), numeradas de 1 a 36, em grade 6x6.
 * Na sua vez o jogador
 * vira 2 cartas: se formarem par, ficam viradas, ele ganha 1 ponto (par) e
 * joga de novo; se errar, as cartas ficam visíveis por 1,5s (a TV agenda a
 * virada de volta com resolveMismatch) e a vez passa.
 * O estado público nunca revela o emoji de uma carta virada para baixo.
 */

export const PAIRS_PER_MATCH = 18
/** Banco de emojis: cada partida sorteia 18 deles para os pares. */
export const PAIR_EMOJIS = [
  '🍕', '🍓', '🚀', '🎸', '⚽', '🌻', '🦋', '🍦',
  '🐶', '🍔', '🎲', '🌵', '🍩', '🚗', '🎈', '🍇',
  '🐢', '🎧', '🌙', '⭐', '🍋', '🦉', '🍿', '🏀',
  '🎁', '🍄', '🐠', '🍉',
]
export const MISMATCH_REVEAL_MS = 1500

export interface MemoryCard {
  emoji: string
  /** ID de quem encontrou o par; null = ainda não encontrada. */
  matchedBy: string | null
}

/** Estado interno da TV — conhece todos os emojis. Nunca sai da TV. */
export interface MemoryState {
  game: 'memoria'
  round: number
  phase: 'playing' | 'round-over'
  cards: MemoryCard[]
  /** Cartas viradas na jogada atual (0, 1 ou 2 aguardando virar de volta). */
  flipped: number[]
  currentPlayerId: string | null
  /** Pares acumulados entre partidas. */
  scores: Record<string, number>
  /** Pares encontrados nesta partida. */
  pairsThisRound: Record<string, number>
  winnerId: string | null
  lastMessage: string
}

export interface MemoryPublicCard {
  /** Só aparece se a carta está virada para cima ou já foi encontrada. */
  emoji: string | null
  matchedBy: string | null
  faceUp: boolean
}

export interface MemoryPublicState {
  game: 'memoria'
  round: number
  phase: 'playing' | 'round-over'
  cards: MemoryPublicCard[]
  flipped: number[]
  currentPlayerId: string | null
  scores: Record<string, number>
  pairsThisRound: Record<string, number>
  winnerId: string | null
  lastMessage: string
}

export function toMemoryPublicState(state: MemoryState): MemoryPublicState {
  return {
    game: 'memoria',
    round: state.round,
    phase: state.phase,
    cards: state.cards.map((card, index) => {
      const faceUp = card.matchedBy !== null || state.flipped.includes(index)
      return {
        emoji: faceUp ? card.emoji : null,
        matchedBy: card.matchedBy,
        faceUp,
      }
    }),
    flipped: state.flipped,
    currentPlayerId: state.currentPlayerId,
    scores: state.scores,
    pairsThisRound: state.pairsThisRound,
    winnerId: state.winnerId,
    lastMessage: state.lastMessage,
  }
}

export function isMemoryPublicState(value: unknown): value is MemoryPublicState {
  return (
    typeof value === 'object' &&
    value !== null &&
    (value as { game?: string }).game === 'memoria'
  )
}

function shuffledDeck(): MemoryCard[] {
  const pool = [...PAIR_EMOJIS]
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[pool[i], pool[j]] = [pool[j], pool[i]]
  }
  const chosen = pool.slice(0, PAIRS_PER_MATCH)
  const emojis = [...chosen, ...chosen]
  for (let i = emojis.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[emojis[i], emojis[j]] = [emojis[j], emojis[i]]
  }
  return emojis.map((emoji) => ({ emoji, matchedBy: null }))
}

export function createMemoryMatch(options: {
  round: number
  players: Player[]
  scores: Record<string, number>
  starterId: string | null
}): MemoryState {
  const starter =
    options.players.find((p) => p.id === options.starterId) ?? options.players[0]
  return {
    game: 'memoria',
    round: options.round,
    phase: 'playing',
    cards: shuffledDeck(),
    flipped: [],
    currentPlayerId: starter?.id ?? null,
    scores: { ...options.scores },
    pairsThisRound: {},
    winnerId: null,
    lastMessage: starter
      ? `Partida ${options.round}! ${PAIRS_PER_MATCH} pares escondidos. Vez de ${starter.name} — escolha 2 cartas.`
      : `Partida ${options.round}!`,
  }
}

function nextPlayerId(players: Player[], currentPlayerId: string | null): string | null {
  if (players.length === 0) return null
  const index = players.findIndex((p) => p.id === currentPlayerId)
  if (index === -1) return players[0].id
  return players[(index + 1) % players.length].id
}

/**
 * Vira uma carta. Retorna o novo estado, ou null se deve ser ignorada
 * (não é a vez, carta já encontrada/virada, duas cartas aguardando).
 */
export function applyFlip(
  state: MemoryState,
  playerId: string,
  cardIndex: number,
  players: Player[],
): MemoryState | null {
  if (state.phase !== 'playing') return null
  if (state.currentPlayerId !== playerId) return null
  if (!Number.isInteger(cardIndex) || cardIndex < 0 || cardIndex >= state.cards.length) return null
  if (state.flipped.length >= 2) return null
  if (state.flipped.includes(cardIndex)) return null
  const card = state.cards[cardIndex]
  if (!card || card.matchedBy !== null) return null
  const player = players.find((p) => p.id === playerId)
  if (!player) return null

  const flipped = [...state.flipped, cardIndex]

  // Primeira carta da jogada: só vira e espera a segunda.
  if (flipped.length === 1) {
    return {
      ...state,
      flipped,
      lastMessage: `${player.name} virou a carta ${cardIndex + 1}: ${card.emoji} Escolha outra carta.`,
    }
  }

  const [firstIndex, secondIndex] = flipped
  const first = state.cards[firstIndex]
  const second = state.cards[secondIndex]

  // Não é par: as duas ficam visíveis até a TV chamar resolveMismatch.
  if (first.emoji !== second.emoji) {
    return {
      ...state,
      flipped,
      lastMessage: `${player.name} virou ${first.emoji} e ${second.emoji}… não é par. ❌`,
    }
  }

  // Par encontrado: fica virado, +1 ponto e joga de novo.
  const cards = state.cards.map((c, i) =>
    i === firstIndex || i === secondIndex ? { ...c, matchedBy: playerId } : c,
  )
  const scores = { ...state.scores, [playerId]: (state.scores[playerId] ?? 0) + 1 }
  const pairsThisRound = {
    ...state.pairsThisRound,
    [playerId]: (state.pairsThisRound[playerId] ?? 0) + 1,
  }
  const allMatched = cards.every((c) => c.matchedBy !== null)

  if (!allMatched) {
    return {
      ...state,
      cards,
      flipped: [],
      scores,
      pairsThisRound,
      lastMessage: `${player.name} encontrou o par ${first.emoji}${first.emoji}! +1 par. Joga de novo! 🎯`,
    }
  }

  const best = Math.max(...players.map((p) => pairsThisRound[p.id] ?? 0))
  const champions = players.filter((p) => (pairsThisRound[p.id] ?? 0) === best)
  const winner = champions.length === 1 ? champions[0] : null
  return {
    ...state,
    cards,
    flipped: [],
    scores,
    pairsThisRound,
    phase: 'round-over',
    winnerId: winner?.id ?? null,
    lastMessage: winner
      ? `Fim de partida! ${winner.avatar} ${winner.name} venceu com ${best} ${best === 1 ? 'par' : 'pares'}! 🏆`
      : `Fim de partida! Empate com ${best} pares: ${champions.map((p) => p.name).join(' e ')}. 🤝`,
  }
}

/**
 * Depois de 1,5s mostrando o erro: vira as cartas de volta e passa a vez.
 * Chamado pela TV; retorna null se não há erro aguardando.
 */
export function resolveMismatch(
  state: MemoryState,
  players: Player[],
): MemoryState | null {
  if (state.phase !== 'playing' || state.flipped.length !== 2) return null
  const [a, b] = state.flipped
  if (state.cards[a].emoji === state.cards[b].emoji) return null
  const nextId = nextPlayerId(players, state.currentPlayerId)
  const nextPlayer = players.find((p) => p.id === nextId)
  return {
    ...state,
    flipped: [],
    currentPlayerId: nextId,
    lastMessage: nextPlayer
      ? `Cartas viradas de volta. Vez de ${nextPlayer.name}.`
      : 'Cartas viradas de volta.',
  }
}
