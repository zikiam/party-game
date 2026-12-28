import type { Player } from '../lib/types'

/**
 * Mega Senha 2 vs 2: duplas sorteadas, turnos de 60s alternados,
 * papéis de Dica/Adivinhador alternam a cada turno da dupla,
 * 2 pulos por turno e meta de 10 pontos. A senha ativa só é enviada
 * ao celular do jogador Dica — nunca para a TV nem para os outros.
 * Ranking individual: +1 para os dois integrantes da dupla a cada
 * palavra acertada, acumulando entre partidas (duplas novas).
 */

export const SENHA_TURN_SECONDS = 60
export const SENHA_SKIPS_PER_TURN = 2
export const SENHA_TARGET_POINTS = 10

export const SENHA_CATEGORIES: { name: string; emoji: string; words: string[] }[] = [
  {
    name: 'Objetos',
    emoji: '🎸',
    words: [
      'Guarda-chuva', 'Bicicleta', 'Geladeira', 'Relógio', 'Mochila',
      'Tesoura', 'Lanterna', 'Espelho', 'Telefone', 'Cadeira',
      'Violão', 'Óculos de sol',
    ],
  },
  {
    name: 'Animais',
    emoji: '🦁',
    words: [
      'Elefante', 'Girafa', 'Pinguim', 'Borboleta', 'Tartaruga',
      'Canguru', 'Golfinho', 'Coruja', 'Zebra', 'Hipopótamo',
      'Formiga', 'Tubarão',
    ],
  },
  {
    name: 'Filmes e Cultura',
    emoji: '🎬',
    words: [
      'Cinema', 'Pipoca', 'Super-herói', 'Pirata', 'Castelo',
      'Dragão', 'Robô', 'Mágico', 'Tesouro', 'Foguete',
      'Vampiro', 'Sereia',
    ],
  },
  {
    name: 'Lugares',
    emoji: '🗺️',
    words: [
      'Praia', 'Montanha', 'Deserto', 'Floresta', 'Ilha',
      'Fazenda', 'Aeroporto', 'Biblioteca', 'Mercado', 'Estádio',
      'Cachoeira', 'Farol',
    ],
  },
  {
    name: 'Comidas',
    emoji: '🍕',
    words: [
      'Pizza', 'Brigadeiro', 'Feijoada', 'Sorvete', 'Pão de queijo',
      'Banana', 'Chocolate', 'Açaí', 'Coxinha', 'Melancia',
      'Hambúrguer', 'Queijo',
    ],
  },
  {
    name: 'Profissões',
    emoji: '👩‍🚀',
    words: [
      'Astronauta', 'Bombeiro', 'Professor', 'Médico', 'Piloto',
      'Cozinheiro', 'Policial', 'Cantor', 'Jardineiro', 'Dentista',
      'Eletricista', 'Fotógrafo',
    ],
  },
]

export type SenhaTeam = 'A' | 'B'

export interface SenhaHistoryEntry {
  team: SenhaTeam
  word: string
  result: 'correct' | 'skipped' | 'timeout'
}

export interface SenhaState {
  game: 'senha'
  round: number
  phase: 'playing' | 'round-over'
  playerIds: string[]
  teams: Record<SenhaTeam, [string, string]>
  /** Índice (0/1) de quem é o Dica no próximo turno de cada dupla. */
  dicaIndex: Record<SenhaTeam, number>
  activeTeam: SenhaTeam
  turn: number
  category: string
  categoryEmoji: string
  /** Senha ativa — segredo do jogador Dica. */
  word: string
  usedWords: string[]
  skipsLeft: number
  turnCorrect: number
  teamScores: Record<SenhaTeam, number>
  scores: Record<string, number>
  /** Palavras acertadas por jogador (ranking individual da partida). */
  individualScores: Record<string, number>
  history: SenhaHistoryEntry[]
  endsAt: number
  winnerTeam: SenhaTeam | null
  lastMessage: string
}

export interface SenhaPublicState {
  game: 'senha'
  round: number
  phase: 'playing' | 'round-over'
  playerIds: string[]
  teams: Record<SenhaTeam, [string, string]>
  dicaId: string
  guesserId: string
  activeTeam: SenhaTeam
  turn: number
  category: string
  categoryEmoji: string
  /** Só preenchida para o celular do jogador Dica. */
  word: string | null
  skipsLeft: number
  turnCorrect: number
  teamScores: Record<SenhaTeam, number>
  scores: Record<string, number>
  individualScores: Record<string, number>
  history: SenhaHistoryEntry[]
  endsAt: number
  winnerTeam: SenhaTeam | null
  lastMessage: string
}

function shuffle<T>(list: T[]): T[] {
  const copy = [...list]
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[copy[i], copy[j]] = [copy[j], copy[i]]
  }
  return copy
}

export function dicaIdOf(state: SenhaState): string {
  return state.teams[state.activeTeam][state.dicaIndex[state.activeTeam]]
}

export function guesserIdOf(state: SenhaState): string {
  return state.teams[state.activeTeam][1 - state.dicaIndex[state.activeTeam]]
}

function drawWord(usedWords: string[]): { category: string; emoji: string; word: string } {
  const all = SENHA_CATEGORIES.flatMap((category) =>
    category.words
      .filter((word) => !usedWords.includes(word))
      .map((word) => ({ category: category.name, emoji: category.emoji, word })),
  )
  const pool = all.length > 0 ? all : SENHA_CATEGORIES.flatMap((category) =>
    category.words.map((word) => ({
      category: category.name,
      emoji: category.emoji,
      word,
    })),
  )
  return pool[Math.floor(Math.random() * pool.length)]
}

export function createSenhaMatch(options: {
  round: number
  players: Player[]
  scores: Record<string, number>
  individualScores?: Record<string, number>
}): SenhaState | null {
  const players = options.players.slice(0, 4)
  if (players.length < 4) return null
  const shuffled = shuffle(players)
  const teams: Record<SenhaTeam, [string, string]> = {
    A: [shuffled[0].id, shuffled[1].id],
    B: [shuffled[2].id, shuffled[3].id],
  }
  const drawn = drawWord([])
  const dica = shuffled[0]
  const guesser = shuffled[1]
  return {
    game: 'senha',
    round: options.round,
    phase: 'playing',
    playerIds: players.map((p) => p.id),
    teams,
    dicaIndex: { A: 0, B: 0 },
    activeTeam: 'A',
    turn: 1,
    category: drawn.category,
    categoryEmoji: drawn.emoji,
    word: drawn.word,
    usedWords: [drawn.word],
    skipsLeft: SENHA_SKIPS_PER_TURN,
    turnCorrect: 0,
    teamScores: { A: 0, B: 0 },
    scores: { ...options.scores },
    individualScores: Object.fromEntries(
      players.map((p) => [p.id, options.individualScores?.[p.id] ?? 0]),
    ),
    history: [],
    endsAt: Date.now() + SENHA_TURN_SECONDS * 1000,
    winnerTeam: null,
    lastMessage: `🔐 Duplas sorteadas! Dupla A começa: ${dica.name} dá as dicas e ${guesser.name} adivinha. ${SENHA_TURN_SECONDS} segundos, valendo!`,
  }
}

export function toSenhaPublicState(
  state: SenhaState,
  viewerId?: string,
): SenhaPublicState {
  const dicaId = dicaIdOf(state)
  return {
    game: 'senha',
    round: state.round,
    phase: state.phase,
    playerIds: state.playerIds,
    teams: state.teams,
    dicaId,
    guesserId: guesserIdOf(state),
    activeTeam: state.activeTeam,
    turn: state.turn,
    category: state.category,
    categoryEmoji: state.categoryEmoji,
    word: viewerId === dicaId && state.phase === 'playing' ? state.word : null,
    skipsLeft: state.skipsLeft,
    turnCorrect: state.turnCorrect,
    teamScores: state.teamScores,
    scores: state.scores,
    individualScores: state.individualScores,
    history: state.history,
    endsAt: state.endsAt,
    winnerTeam: state.winnerTeam,
    lastMessage: state.lastMessage,
  }
}

function nextTurn(state: SenhaState, players: Player[], reason: string): SenhaState {
  const dicaIndex = {
    ...state.dicaIndex,
    [state.activeTeam]: 1 - state.dicaIndex[state.activeTeam],
  }
  const activeTeam: SenhaTeam = state.activeTeam === 'A' ? 'B' : 'A'
  const drawn = drawWord(state.usedWords)
  const next: SenhaState = {
    ...state,
    dicaIndex,
    activeTeam,
    turn: state.turn + 1,
    category: drawn.category,
    categoryEmoji: drawn.emoji,
    word: drawn.word,
    usedWords: [...state.usedWords, drawn.word],
    skipsLeft: SENHA_SKIPS_PER_TURN,
    turnCorrect: 0,
    endsAt: Date.now() + SENHA_TURN_SECONDS * 1000,
    lastMessage: '',
  }
  const dica = players.find((p) => p.id === dicaIdOf(next))
  const guesser = players.find((p) => p.id === guesserIdOf(next))
  return {
    ...next,
    lastMessage: `${reason} Vez da Dupla ${activeTeam}: ${dica?.name ?? ''} dá as dicas e ${guesser?.name ?? ''} adivinha!`,
  }
}

export function applySenhaCorrect(
  state: SenhaState,
  playerId: string,
  players: Player[],
): SenhaState | null {
  if (state.phase !== 'playing' || playerId !== dicaIdOf(state)) return null
  const teamScores = {
    ...state.teamScores,
    [state.activeTeam]: state.teamScores[state.activeTeam] + 1,
  }
  const scores = { ...state.scores }
  for (const id of state.teams[state.activeTeam]) {
    scores[id] = (scores[id] ?? 0) + 1
  }
  const individualScores = { ...state.individualScores }
  for (const id of state.teams[state.activeTeam]) {
    individualScores[id] = (individualScores[id] ?? 0) + 1
  }
  const history = [
    ...state.history,
    { team: state.activeTeam, word: state.word, result: 'correct' as const },
  ]
  if (teamScores[state.activeTeam] >= SENHA_TARGET_POINTS) {
    return {
      ...state,
      phase: 'round-over',
      teamScores,
      scores,
      individualScores,
      history,
      winnerTeam: state.activeTeam,
      lastMessage: `🏆 A Dupla ${state.activeTeam} atingiu ${SENHA_TARGET_POINTS} pontos e venceu o Mega Senha!`,
    }
  }
  const drawn = drawWord(state.usedWords)
  const guesser = players.find((p) => p.id === guesserIdOf(state))
  return {
    ...state,
    teamScores,
    scores,
    individualScores,
    history,
    turnCorrect: state.turnCorrect + 1,
    category: drawn.category,
    categoryEmoji: drawn.emoji,
    word: drawn.word,
    usedWords: [...state.usedWords, drawn.word],
    lastMessage: `✅ ${guesser?.name ?? 'Adivinhador'} acertou "${history[history.length - 1].word}"! Dupla ${state.activeTeam} com ${teamScores[state.activeTeam]} ponto(s). Próxima senha…`,
  }
}

export function applySenhaSkip(
  state: SenhaState,
  playerId: string,
  players: Player[],
): SenhaState | null {
  if (state.phase !== 'playing' || playerId !== dicaIdOf(state)) return null
  if (state.skipsLeft <= 0) return null
  const drawn = drawWord(state.usedWords)
  const dica = players.find((p) => p.id === playerId)
  return {
    ...state,
    skipsLeft: state.skipsLeft - 1,
    history: [
      ...state.history,
      { team: state.activeTeam, word: state.word, result: 'skipped' as const },
    ],
    category: drawn.category,
    categoryEmoji: drawn.emoji,
    word: drawn.word,
    usedWords: [...state.usedWords, drawn.word],
    lastMessage: `⏭️ ${dica?.name ?? 'Dica'} pulou a senha (${state.skipsLeft - 1} pulo(s) restante(s)). Nova senha…`,
  }
}

export function applySenhaEndTurn(
  state: SenhaState,
  players: Player[],
  timedOut = false,
): SenhaState | null {
  if (state.phase !== 'playing') return null
  const withHistory: SenhaState = {
    ...state,
    history: [
      ...state.history,
      {
        team: state.activeTeam,
        word: state.word,
        result: timedOut ? ('timeout' as const) : ('skipped' as const),
      },
    ],
  }
  return nextTurn(
    withHistory,
    players,
    timedOut
      ? `⏰ Tempo esgotado para a Dupla ${state.activeTeam}! (${state.turnCorrect} acerto(s) no turno)`
      : `🏁 Turno da Dupla ${state.activeTeam} encerrado (${state.turnCorrect} acerto(s)).`,
  )
}

export function isSenhaPublicState(value: unknown): value is SenhaPublicState {
  return (
    typeof value === 'object' &&
    value !== null &&
    (value as { game?: unknown }).game === 'senha'
  )
}
