import type { Player } from '../lib/types'

/**
 * Quem sou eu? Cada jogador recebe uma palavra secreta da categoria da
 * rodada; todos veem a palavra dos outros no celular, menos a própria.
 * Na vez, o jogador faz uma pergunta de sim/não em voz alta e a mesa
 * vota SIM / NÃO / TALVEZ. Ao chutar, a mesa valida com Acertou/Errou:
 * maioria de "Acertou" vale 1 ponto, revela a palavra e tira o jogador
 * da fila. A TV nunca mostra palavras ainda secretas.
 */

export const QUEM_CATEGORIES: { name: string; emoji: string; words: string[] }[] = [
  {
    name: 'Cantores e Cantoras',
    emoji: '🎤',
    words: [
      'Roberto Carlos', 'Ivete Sangalo', 'Anitta', 'Michel Teló', 'Luan Santana',
      'Paula Fernandes', 'Wesley Safadão', 'Claudia Leitte', 'Daniel', 'Leonardo',
      'Zezé Di Camargo', 'Sandy', 'Thiaguinho', 'Ludmilla', 'Gusttavo Lima',
      'Michael Jackson', 'Beyoncé', 'Shakira', 'Madonna', 'Elvis Presley',
      'Freddie Mercury', 'Adele', 'Ed Sheeran', 'Taylor Swift', 'Justin Bieber',
      'Rihanna', 'Ariana Grande', 'Bob Marley', 'John Lennon', 'Celine Dion',
    ],
  },
  {
    name: 'Atores e Atrizes',
    emoji: '🎬',
    words: [
      'Fernanda Montenegro', 'Tony Ramos', 'Glória Pires', 'Cauã Reymond', 'Paolla Oliveira',
      'Grazi Massafera', 'Selton Mello', 'Lázaro Ramos', 'Taís Araújo', 'Murilo Benício',
      'Giovanna Antonelli', 'Rodrigo Santoro', 'Ingrid Guimarães', 'Leandro Hassum', 'Fábio Porchat',
      'Tom Cruise', 'Leonardo DiCaprio', 'Brad Pitt', 'Angelina Jolie', 'Julia Roberts',
      'Will Smith', 'Dwayne Johnson', 'Jackie Chan', 'Bruce Lee', 'Marilyn Monroe',
      'Charlie Chaplin', 'Mr. Bean', 'Arnold Schwarzenegger', 'Sylvester Stallone', 'Meryl Streep',
    ],
  },
  {
    name: 'Esporte',
    emoji: '⚽',
    words: [
      'Pelé', 'Neymar', 'Marta', 'Ronaldinho Gaúcho', 'Ronaldo Fenômeno',
      'Ayrton Senna', 'Rebeca Andrade', 'Gabriel Medina', 'Zico', 'Romário',
      'Vini Jr', 'Hortência', 'Oscar Schmidt', 'Daiane dos Santos', 'Falcão do Futsal',
      'Lionel Messi', 'Cristiano Ronaldo', 'Michael Jordan', 'Usain Bolt', 'Serena Williams',
      'Muhammad Ali', 'Mike Tyson', 'Lewis Hamilton', 'Tiger Woods', 'Simone Biles',
      'Kaká', 'Cafu', 'Guga Kuerten', 'Anderson Silva', 'Ronda Rousey',
    ],
  },
  {
    name: 'Personagens Famosos',
    emoji: '🎭',
    words: [
      'Mickey Mouse', 'Homem-Aranha', 'Batman', 'Super-Homem', 'Mulher-Maravilha',
      'Bob Esponja', 'Chaves', 'Chapolin', 'Mônica', 'Cebolinha',
      'Saci-Pererê', 'Papai Noel', 'Hulk', 'Elsa do Frozen', 'Shrek',
      'Pikachu', 'Mario Bros', 'Sonic', 'Harry Potter', 'Darth Vader',
      'Coringa', 'Pato Donald', 'Pernalonga', 'Scooby-Doo', 'Homem de Ferro',
      'Capitão América', 'Thor', 'Cinderela', 'Branca de Neve', 'Homer Simpson',
    ],
  },
  {
    name: 'Apresentadores de TV',
    emoji: '📺',
    words: [
      'Silvio Santos', 'Faustão', 'Ana Maria Braga', 'Luciano Huck', 'Xuxa',
      'Eliana', 'Rodrigo Faro', 'Serginho Groisman', 'Pedro Bial', 'Fátima Bernardes',
      'William Bonner', 'Ratinho', 'Marcos Mion', 'Angélica', 'Maisa',
      'Whindersson Nunes', 'Tiririca', 'Renato Aragão', 'Jô Soares', 'Danilo Gentili',
      'Tatá Werneck', 'Paulo Gustavo', 'Mussum', 'Chico Anysio', 'Oprah Winfrey',
      'Galvão Bueno', 'Casimiro', 'Felipe Neto', 'Virginia Fonseca', 'Carlinhos Maia',
    ],
  },
]

export type AnswerVote = 'sim' | 'nao' | 'talvez'

/** Resultado para a arte grande na TV (resposta da mesa ou chute). */
export interface QuemResult {
  seq: number
  kind: 'answer' | 'guess-correct' | 'guess-wrong'
  answer: AnswerVote | null
  playerId: string
  playerName: string
  /** Só no acerto: a palavra revelada. */
  word: string | null
}

export interface QuemState {
  game: 'quem'
  round: number
  phase: 'playing' | 'guessing' | 'round-over'
  category: string
  categoryEmoji: string
  playerIds: string[]
  /** Palavra secreta de cada jogador — nunca vai para a TV nem para o dono. */
  words: Record<string, string>
  currentPlayerId: string
  starterId: string
  /** Quem já acertou e saiu da fila de palpites. */
  guessedIds: string[]
  /** Votos rápidos da mesa para a pergunta atual. */
  votes: Record<string, AnswerVote>
  /** Quem está chutando agora (fase guessing). */
  guesserId: string | null
  /** Validação da mesa do chute: true = acertou. */
  guessVotes: Record<string, boolean>
  scores: Record<string, number>
  winnerId: string | null
  lastMessage: string
  lastResult: QuemResult | null
  /** Nomes já sorteados nas rodadas anteriores (não repete). */
  usedWords: string[]
}

export interface QuemPublicState {
  game: 'quem'
  round: number
  phase: 'playing' | 'guessing' | 'round-over'
  category: string
  categoryEmoji: string
  playerIds: string[]
  /** Palavra de cada um; null quando é a do próprio dono e ainda secreta. */
  entries: { id: string; word: string | null; guessed: boolean }[]
  currentPlayerId: string
  guessedIds: string[]
  votes: Record<string, AnswerVote>
  guesserId: string | null
  guessVotes: Record<string, boolean>
  scores: Record<string, number>
  winnerId: string | null
  lastMessage: string
  lastResult: QuemResult | null
}

function shuffle<T>(list: T[]): T[] {
  const copy = [...list]
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[copy[i], copy[j]] = [copy[j], copy[i]]
  }
  return copy
}

export function createQuemMatch(options: {
  round: number
  players: Player[]
  scores: Record<string, number>
  starterId: string | null
  usedWords?: string[]
}): QuemState | null {
  const players = options.players
  if (players.length < 2) return null
  // Sorteio misturado de todo o banco, sem dica de categoria e sem
  // repetir nomes das rodadas anteriores (até o banco quase esgotar).
  const allWords = QUEM_CATEGORIES.flatMap((category) => category.words)
  const used = options.usedWords ?? []
  let pool = allWords.filter((word) => !used.includes(word))
  if (pool.length < players.length) pool = allWords
  const deck = shuffle(pool)
  const drawn = deck.slice(0, players.length)
  const words = Object.fromEntries(
    players.map((player, index) => [player.id, drawn[index]]),
  )
  const starter =
    players.find((p) => p.id === options.starterId) ?? players[0]
  return {
    game: 'quem',
    round: options.round,
    phase: 'playing',
    category: 'Pessoas famosas',
    categoryEmoji: '🌟',
    playerIds: players.map((p) => p.id),
    words,
    currentPlayerId: starter.id,
    starterId: starter.id,
    guessedIds: [],
    votes: {},
    guesserId: null,
    guessVotes: {},
    scores: { ...options.scores },
    winnerId: null,
    lastResult: null,
    usedWords: [...used, ...drawn],
    lastMessage: `Rodada ${options.round}! 🌟 Nomes sorteados. Vez de ${starter.name} perguntar.`,
  }
}

export function toQuemPublicState(
  state: QuemState,
  viewerId?: string,
): QuemPublicState {
  const over = state.phase === 'round-over'
  return {
    game: 'quem',
    round: state.round,
    phase: state.phase,
    category: state.category,
    categoryEmoji: state.categoryEmoji,
    playerIds: state.playerIds,
    entries: state.playerIds.map((id) => ({
      id,
      word:
        over || state.guessedIds.includes(id) || (viewerId && viewerId !== id)
          ? state.words[id]
          : null,
      guessed: state.guessedIds.includes(id),
    })),
    currentPlayerId: state.currentPlayerId,
    guessedIds: state.guessedIds,
    votes: state.votes,
    guesserId: state.guesserId,
    guessVotes: state.guessVotes,
    scores: state.scores,
    winnerId: state.winnerId,
    lastResult: state.lastResult,
    lastMessage: state.lastMessage,
  }
}

function nextActiveId(state: QuemState, fromId: string, guessedIds: string[]): string {
  const order = state.playerIds
  const start = order.indexOf(fromId)
  for (let step = 1; step <= order.length; step++) {
    const candidate = order[(start + step) % order.length]
    if (!guessedIds.includes(candidate)) return candidate
  }
  return fromId
}

export function applyPassTurn(
  state: QuemState,
  playerId: string,
  players: Player[],
): QuemState | null {
  if (state.phase !== 'playing' || state.currentPlayerId !== playerId) return null
  const nextId = nextActiveId(state, playerId, state.guessedIds)
  const next = players.find((p) => p.id === nextId)
  return {
    ...state,
    currentPlayerId: nextId,
    votes: {},
    lastMessage: `Vez de ${next?.name ?? ''} fazer uma pergunta.`,
  }
}

export function applyAnswerVote(
  state: QuemState,
  playerId: string,
  vote: AnswerVote,
  players: Player[] = [],
): QuemState | null {
  if (state.phase !== 'playing') return null
  if (!state.playerIds.includes(playerId)) return null
  if (playerId === state.currentPlayerId) return null
  const votes = { ...state.votes, [playerId]: vote }
  const eligible = state.playerIds.length - 1
  const counts: Record<AnswerVote, number> = { sim: 0, nao: 0, talvez: 0 }
  for (const value of Object.values(votes)) counts[value] += 1
  const winner = (Object.keys(counts) as AnswerVote[]).find(
    (option) => counts[option] > eligible / 2,
  )
  if (!winner) return { ...state, votes }
  // Maioria da mesa votou igual: a vez passa automaticamente.
  const asker = players.find((p) => p.id === state.currentPlayerId)
  const nextId = nextActiveId(state, state.currentPlayerId, state.guessedIds)
  const next = players.find((p) => p.id === nextId)
  const label = winner === 'sim' ? 'SIM' : winner === 'nao' ? 'NÃO' : 'TALVEZ'
  return {
    ...state,
    votes: {},
    currentPlayerId: nextId,
    lastResult: {
      seq: (state.lastResult?.seq ?? 0) + 1,
      kind: 'answer',
      answer: winner,
      playerId: state.currentPlayerId,
      playerName: asker?.name ?? 'Jogador',
      word: null,
    },
    lastMessage: `A mesa respondeu ${label} para ${asker?.name ?? 'o perguntante'}! Vez de ${next?.name ?? ''} perguntar.`,
  }
}

export function applyStartGuess(
  state: QuemState,
  playerId: string,
  players: Player[],
): QuemState | null {
  if (state.phase !== 'playing' || state.currentPlayerId !== playerId) return null
  const player = players.find((p) => p.id === playerId)
  return {
    ...state,
    phase: 'guessing',
    guesserId: playerId,
    guessVotes: {},
    lastResult: null,
    lastMessage: `🎯 ${player?.name ?? 'Jogador'} vai chutar! Mesa, ele acertou?`,
  }
}

export function applyGuessVote(
  state: QuemState,
  playerId: string,
  correct: boolean,
  players: Player[],
): QuemState | null {
  if (state.phase !== 'guessing' || !state.guesserId) return null
  if (!state.playerIds.includes(playerId) || playerId === state.guesserId) {
    return null
  }
  const guessVotes = { ...state.guessVotes, [playerId]: correct }
  const eligible = state.playerIds.length - 1
  const correctVotes = Object.values(guessVotes).filter(Boolean).length
  const wrongVotes = Object.values(guessVotes).length - correctVotes
  const guesser = players.find((p) => p.id === state.guesserId)
  const word = state.words[state.guesserId]

  const decided =
    correctVotes > eligible / 2
      ? true
      : wrongVotes > eligible / 2 ||
          (Object.keys(guessVotes).length === eligible && correctVotes <= eligible / 2)
        ? false
        : null
  if (decided === null) return { ...state, guessVotes }

  if (!decided) {
    const nextId = nextActiveId(state, state.guesserId, state.guessedIds)
    const next = players.find((p) => p.id === nextId)
    return {
      ...state,
      phase: 'playing',
      guesserId: null,
      guessVotes: {},
      votes: {},
      currentPlayerId: nextId,
      lastResult: {
        seq: (state.lastResult?.seq ?? 0) + 1,
        kind: 'guess-wrong',
        answer: null,
        playerId: state.guesserId,
        playerName: guesser?.name ?? 'Jogador',
        word: null,
      },
      lastMessage: `❌ ${guesser?.name ?? 'Jogador'} não é ele(a)! Vez de ${next?.name ?? ''} perguntar.`,
    }
  }

  const guessedIds = [...state.guessedIds, state.guesserId]
  // Pontos pela ordem de acerto: com N jogadores, o 1º ganha N-1,
  // o 2º N-2, ..., o último 0.
  const points = state.playerIds.length - 1 - state.guessedIds.length
  const scores = {
    ...state.scores,
    [state.guesserId]: (state.scores[state.guesserId] ?? 0) + points,
  }
  if (guessedIds.length === state.playerIds.length) {
    const best = Math.max(...state.playerIds.map((id) => scores[id] ?? 0))
    const winners = state.playerIds.filter((id) => (scores[id] ?? 0) === best)
    return {
      ...state,
      phase: 'round-over',
      guesserId: null,
      guessVotes: {},
      votes: {},
      guessedIds,
      scores,
      winnerId: winners.length === 1 ? winners[0] : null,
      lastResult: {
        seq: (state.lastResult?.seq ?? 0) + 1,
        kind: 'guess-correct',
        answer: null,
        playerId: state.guesserId,
        playerName: guesser?.name ?? 'Jogador',
        word,
      },
      lastMessage: `🎉 ${guesser?.name ?? 'Jogador'} é ${word}! +${points} ponto(s). Todos descobriram quem são!`,
    }
  }
  const nextId = nextActiveId(state, state.guesserId, guessedIds)
  const next = players.find((p) => p.id === nextId)
  return {
    ...state,
    phase: 'playing',
    guesserId: null,
    guessVotes: {},
    votes: {},
    guessedIds,
    scores,
    currentPlayerId: nextId,
    lastResult: {
      seq: (state.lastResult?.seq ?? 0) + 1,
      kind: 'guess-correct',
      answer: null,
      playerId: state.guesserId,
      playerName: guesser?.name ?? 'Jogador',
      word,
    },
    lastMessage: `✅ ${guesser?.name ?? 'Jogador'} é ${word}! +${points} ponto(s). Vez de ${next?.name ?? ''} perguntar.`,
  }
}

export function applyEndRound(state: QuemState): QuemState | null {
  if (state.phase === 'round-over') return null
  return {
    ...state,
    phase: 'round-over',
    guesserId: null,
    lastMessage: '🏁 Rodada encerrada pelo host! Revelando todas as palavras…',
  }
}

export function isQuemPublicState(value: unknown): value is QuemPublicState {
  return (
    typeof value === 'object' &&
    value !== null &&
    (value as { game?: unknown }).game === 'quem'
  )
}
