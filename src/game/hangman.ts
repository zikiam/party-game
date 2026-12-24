import type { GameAction, Player } from '../lib/types'

/**
 * Jogo da Forca — lógica pura, executada na TV (autoridade do jogo).
 * Os celulares só enviam chutes e recebem o estado público, que nunca
 * contém a palavra secreta enquanto a rodada está em andamento.
 *
 * Disputa entre jogadores (estilo Roda a Roda): a palavra é a mesma para
 * todos, mas cada jogador tem o SEU boneco. Acertar a letra mantém a vez;
 * errar desenha uma parte no próprio boneco e passa a vez. Com 6 erros o
 * jogador é enforcado e fica fora até a próxima rodada.
 */

export const MAX_ERRORS = 6
export const POINTS_PER_LETTER = 10
export const POINTS_WORD_GUESS = 50
export const POINTS_COMPLETING_WORD = 30

interface WordEntry {
  word: string
  category: string
}

/** Lista fixa de 50 palavras para testar (sem acento, teclado A-Z). */
export const WORDS: WordEntry[] = [
  // Animais
  { word: 'ELEFANTE', category: 'Animal' },
  { word: 'GIRAFA', category: 'Animal' },
  { word: 'TARTARUGA', category: 'Animal' },
  { word: 'BORBOLETA', category: 'Animal' },
  { word: 'CACHORRO', category: 'Animal' },
  { word: 'GOLFINHO', category: 'Animal' },
  { word: 'PINGUIM', category: 'Animal' },
  { word: 'CORUJA', category: 'Animal' },
  { word: 'CAVALO', category: 'Animal' },
  { word: 'MACACO', category: 'Animal' },
  // Comidas
  { word: 'CHOCOLATE', category: 'Comida' },
  { word: 'PIPOCA', category: 'Comida' },
  { word: 'ABACAXI', category: 'Comida' },
  { word: 'MORANGO', category: 'Comida' },
  { word: 'LASANHA', category: 'Comida' },
  { word: 'BRIGADEIRO', category: 'Comida' },
  { word: 'MELANCIA', category: 'Comida' },
  { word: 'QUEIJO', category: 'Comida' },
  { word: 'BANANA', category: 'Comida' },
  { word: 'SORVETE', category: 'Comida' },
  // Objetos
  { word: 'COMPUTADOR', category: 'Objeto' },
  { word: 'BICICLETA', category: 'Objeto' },
  { word: 'GUITARRA', category: 'Objeto' },
  { word: 'RELOGIO', category: 'Objeto' },
  { word: 'TELEFONE', category: 'Objeto' },
  { word: 'MOCHILA', category: 'Objeto' },
  { word: 'TESOURA', category: 'Objeto' },
  { word: 'JANELA', category: 'Objeto' },
  { word: 'CADEIRA', category: 'Objeto' },
  { word: 'ESPELHO', category: 'Objeto' },
  // Natureza e lugares
  { word: 'MONTANHA', category: 'Natureza' },
  { word: 'FLORESTA', category: 'Natureza' },
  { word: 'PRAIA', category: 'Lugar' },
  { word: 'DESERTO', category: 'Natureza' },
  { word: 'CACHOEIRA', category: 'Natureza' },
  { word: 'VULCAO', category: 'Natureza' },
  { word: 'PLANETA', category: 'Natureza' },
  { word: 'ESTRELA', category: 'Natureza' },
  { word: 'OCEANO', category: 'Natureza' },
  { word: 'ARCOIRIS', category: 'Natureza' },
  // Pessoas, festa e aventura
  { word: 'BOMBEIRO', category: 'Profissão' },
  { word: 'PROFESSOR', category: 'Profissão' },
  { word: 'MEDICO', category: 'Profissão' },
  { word: 'PILOTO', category: 'Profissão' },
  { word: 'ARTISTA', category: 'Profissão' },
  { word: 'FUTEBOL', category: 'Esporte' },
  { word: 'CARNAVAL', category: 'Festa' },
  { word: 'BIBLIOTECA', category: 'Lugar' },
  { word: 'FOGUETE', category: 'Aventura' },
  { word: 'TESOURO', category: 'Aventura' },
]

export type HangmanPhase = 'playing' | 'round-over'

/** Estado interno da TV — inclui a palavra secreta. Nunca sai da TV. */
export interface HangmanState {
  game: 'forca'
  round: number
  phase: HangmanPhase
  word: string
  category: string
  usedLetters: string[]
  wrongLetters: string[]
  wrongWordGuesses: string[]
  /** Erros de cada jogador no próprio boneco (6 = enforcado). */
  errorsByPlayer: Record<string, number>
  currentPlayerId: string | null
  scores: Record<string, number>
  lastMessage: string
  winnerId: string | null
}

/** Estado público enviado aos celulares (sem a palavra secreta). */
export interface HangmanPublicState {
  game: 'forca'
  round: number
  phase: HangmanPhase
  category: string
  /** Letras reveladas; null = ainda escondida. */
  maskedWord: (string | null)[]
  usedLetters: string[]
  wrongLetters: string[]
  errorsByPlayer: Record<string, number>
  maxErrors: number
  currentPlayerId: string | null
  scores: Record<string, number>
  lastMessage: string
  winnerId: string | null
  /** Só é revelada quando a rodada termina. */
  revealedWord: string | null
}

export function toPublicState(state: HangmanState): HangmanPublicState {
  const over = state.phase === 'round-over'
  return {
    game: 'forca',
    round: state.round,
    phase: state.phase,
    category: state.category,
    maskedWord: state.word
      .split('')
      .map((letter) => (over || state.usedLetters.includes(letter) ? letter : null)),
    usedLetters: state.usedLetters,
    wrongLetters: state.wrongLetters,
    errorsByPlayer: state.errorsByPlayer,
    maxErrors: MAX_ERRORS,
    currentPlayerId: state.currentPlayerId,
    scores: state.scores,
    lastMessage: state.lastMessage,
    winnerId: state.winnerId,
    revealedWord: over ? state.word : null,
  }
}

export function isHangmanPublicState(value: unknown): value is HangmanPublicState {
  return (
    typeof value === 'object' &&
    value !== null &&
    (value as { game?: string }).game === 'forca'
  )
}

function pickWord(previousWord: string | null): WordEntry {
  const options = WORDS.filter((entry) => entry.word !== previousWord)
  return options[Math.floor(Math.random() * options.length)]
}

export function createRound(options: {
  round: number
  players: Player[]
  scores: Record<string, number>
  currentPlayerId: string | null
  previousWord: string | null
}): HangmanState {
  const { word, category } = pickWord(options.previousWord)
  const firstPlayer =
    options.players.find((p) => p.id === options.currentPlayerId) ??
    options.players[0]
  return {
    game: 'forca',
    round: options.round,
    phase: 'playing',
    word,
    category,
    usedLetters: [],
    wrongLetters: [],
    wrongWordGuesses: [],
    errorsByPlayer: Object.fromEntries(options.players.map((p) => [p.id, 0])),
    currentPlayerId: firstPlayer?.id ?? null,
    scores: { ...options.scores },
    lastMessage: firstPlayer
      ? `Rodada ${options.round}! Vez de ${firstPlayer.name}.`
      : `Rodada ${options.round}!`,
    winnerId: null,
  }
}

/** Próximo jogador conectado depois do atual (ordem de entrada na sala). */
export function nextPlayerId(
  players: Player[],
  currentPlayerId: string | null,
): string | null {
  if (players.length === 0) return null
  const index = players.findIndex((p) => p.id === currentPlayerId)
  if (index === -1) return players[0].id
  return players[(index + 1) % players.length].id
}

export function isEliminated(
  errorsByPlayer: Record<string, number>,
  playerId: string,
): boolean {
  return (errorsByPlayer[playerId] ?? 0) >= MAX_ERRORS
}

/** Próximo jogador ainda vivo depois do atual; null se todos enforcaram. */
export function nextAlivePlayerId(
  players: Player[],
  errorsByPlayer: Record<string, number>,
  currentPlayerId: string | null,
): string | null {
  if (players.length === 0) return null
  const start = players.findIndex((p) => p.id === currentPlayerId)
  for (let step = 1; step <= players.length; step++) {
    const candidate = players[(start + step) % players.length]
    if (!isEliminated(errorsByPlayer, candidate.id)) return candidate.id
  }
  return null
}

function normalize(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toUpperCase()
    .replace(/[^A-Z]/g, '')
}

function isWordComplete(state: HangmanState): boolean {
  return state.word.split('').every((letter) => state.usedLetters.includes(letter))
}

/**
 * Aplica um chute. Retorna o novo estado, ou null se o chute deve ser
 * ignorado (não é a vez do jogador, letra repetida, rodada encerrada).
 *
 * Acerto mantém a vez (estilo Roda a Roda). Erro desenha no boneco do
 * próprio jogador e passa a vez ao próximo ainda vivo; com 6 erros o
 * jogador é enforcado e sai da disputa da rodada.
 */
export function applyGuess(
  state: HangmanState,
  playerId: string,
  action: Exclude<GameAction, { type: 'place-mark' } | { type: 'flip-card' } | { type: 'fire-shot' }>,
  players: Player[],
): HangmanState | null {
  if (state.phase !== 'playing') return null
  if (state.currentPlayerId !== playerId) return null
  const player = players.find((p) => p.id === playerId)
  if (!player) return null
  if (isEliminated(state.errorsByPlayer, playerId)) return null

  const next: HangmanState = {
    ...state,
    usedLetters: [...state.usedLetters],
    wrongLetters: [...state.wrongLetters],
    wrongWordGuesses: [...state.wrongWordGuesses],
    errorsByPlayer: { ...state.errorsByPlayer },
    scores: { ...state.scores },
  }
  const addPoints = (points: number) => {
    next.scores[playerId] = (next.scores[playerId] ?? 0) + points
  }

  /** Erro: parte nova no boneco do jogador e vez para o próximo vivo. */
  const registerError = () => {
    next.errorsByPlayer[playerId] = (next.errorsByPlayer[playerId] ?? 0) + 1
    const hanged = isEliminated(next.errorsByPlayer, playerId)
    if (hanged) {
      next.lastMessage += ` ${player.name} foi enforcado! 😵`
    }
    const nextId = nextAlivePlayerId(players, next.errorsByPlayer, playerId)
    if (nextId === null) {
      next.phase = 'round-over'
      next.winnerId = null
      next.currentPlayerId = null
      next.lastMessage += ` Todos foram enforcados! A palavra era ${next.word}.`
    } else {
      next.currentPlayerId = nextId
      if (nextId !== playerId) {
        const nextPlayer = players.find((p) => p.id === nextId)
        if (nextPlayer) next.lastMessage += ` Vez de ${nextPlayer.name}.`
      }
    }
  }

  if (action.type === 'guess-letter') {
    const letter = normalize(action.letter).slice(0, 1)
    if (!letter || next.usedLetters.includes(letter)) return null
    next.usedLetters.push(letter)

    if (next.word.includes(letter)) {
      const occurrences = next.word.split('').filter((l) => l === letter).length
      const points = occurrences * POINTS_PER_LETTER
      addPoints(points)
      if (isWordComplete(next)) {
        addPoints(POINTS_COMPLETING_WORD)
        next.phase = 'round-over'
        next.winnerId = playerId
        next.lastMessage = `${player.name} completou a palavra ${next.word}! +${POINTS_COMPLETING_WORD} de bônus. 🏆`
      } else {
        // Acertou: continua jogando.
        next.lastMessage = `${player.name} acertou a letra ${letter}! +${points} pontos. Joga de novo! 🎯`
      }
    } else {
      next.wrongLetters.push(letter)
      next.lastMessage = `${player.name} chutou ${letter}… não tem. ❌`
      registerError()
    }
    return next
  }

  // Chute da palavra inteira
  const guess = normalize(action.word)
  if (!guess || next.wrongWordGuesses.includes(guess)) return null
  if (guess === next.word) {
    addPoints(POINTS_WORD_GUESS)
    next.phase = 'round-over'
    next.winnerId = playerId
    next.lastMessage = `${player.name} chutou a palavra inteira: ${next.word}! +${POINTS_WORD_GUESS} pontos. 🏆`
  } else {
    next.wrongWordGuesses.push(guess)
    next.lastMessage = `${player.name} chutou “${guess}”… não é essa. ❌`
    registerError()
  }
  return next
}
