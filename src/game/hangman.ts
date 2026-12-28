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
 *
 * Cada rodada sorteia o tipo com a mesma probabilidade (1/3 para
 * cada): uma palavra, DUAS palavras relacionadas ou TRÊS palavras
 * relacionadas (mesma categoria), empilhadas uma abaixo da outra na
 * TV, para descobrir ao mesmo tempo: a letra vale para todas.
 * Palavras não repetem entre rodadas até o banco quase esgotar.
 */

export const MAX_ERRORS = 6
export const POINTS_PER_LETTER = 10
export const POINTS_WORD_GUESS = 50
export const POINTS_COMPLETING_WORD = 30

interface WordEntry {
  word: string
  category: string
}

const BANK: Record<string, string[]> = {
  Animal: [
    'ELEFANTE', 'GIRAFA', 'TARTARUGA', 'BORBOLETA', 'CACHORRO', 'GOLFINHO',
    'PINGUIM', 'CORUJA', 'CAVALO', 'MACACO', 'LEAO', 'TIGRE', 'ZEBRA',
    'HIPOPOTAMO', 'RINOCERONTE', 'CANGURU', 'PANDA', 'LOBO', 'RAPOSA',
    'COELHO', 'GATO', 'GALINHA', 'PATO', 'SAPO', 'COBRA', 'JACARE',
    'TUBARAO', 'BALEIA', 'POLVO', 'ARANHA', 'ABELHA', 'FORMIGA',
    'MOSQUITO', 'URSO', 'VEADO', 'ESQUILO', 'CASTOR', 'FLAMINGO',
    'AVESTRUZ', 'MORCEGO',
  ],
  Comida: [
    'CHOCOLATE', 'PIPOCA', 'ABACAXI', 'MORANGO', 'LASANHA', 'BRIGADEIRO',
    'MELANCIA', 'QUEIJO', 'BANANA', 'SORVETE', 'PIZZA', 'HAMBURGUER',
    'MACARRAO', 'FEIJOADA', 'CHURRASCO', 'SALADA', 'SANDUICHE', 'BOLO',
    'BISCOITO', 'PUDIM', 'TAPIOCA', 'COXINHA', 'PASTEL', 'ESFIHA',
    'LARANJA', 'MACA', 'UVA', 'PERA', 'MANGA', 'LIMAO', 'ABACATE',
    'CENOURA', 'BATATA', 'TOMATE', 'CEBOLA', 'ALFACE', 'ARROZ', 'FEIJAO',
    'FAROFA', 'VITAMINA',
  ],
  Objeto: [
    'COMPUTADOR', 'BICICLETA', 'GUITARRA', 'RELOGIO', 'TELEFONE', 'MOCHILA',
    'TESOURA', 'JANELA', 'CADEIRA', 'ESPELHO', 'MESA', 'SOFA', 'CAMA',
    'LAMPADA', 'GELADEIRA', 'FOGAO', 'TELEVISAO', 'RADIO', 'CAMERA',
    'OCULOS', 'CHAVE', 'LIVRO', 'CADERNO', 'LAPIS', 'CANETA', 'BORRACHA',
    'REGUA', 'MARTELO', 'PARAFUSO', 'VASSOURA', 'BALDE', 'GARRAFA',
    'PRATO', 'COPO', 'GARFO', 'FACA', 'COLHER', 'PANELA', 'CHUVEIRO',
    'TOALHA',
  ],
  Natureza: [
    'MONTANHA', 'FLORESTA', 'DESERTO', 'CACHOEIRA', 'VULCAO', 'PLANETA',
    'ESTRELA', 'OCEANO', 'ARCOIRIS', 'RIO', 'LAGO', 'ILHA', 'VALE',
    'CAVERNA', 'PEDRA', 'AREIA', 'NEVE', 'CHUVA', 'VENTO', 'TROVAO',
    'RELAMPAGO', 'NUVEM', 'SOL', 'LUA', 'COMETA', 'METEORO', 'GALAXIA',
    'UNIVERSO', 'ARVORE', 'FLOR', 'FOLHA', 'SEMENTE', 'RAIZ', 'GRAMA',
    'JARDIM', 'BOSQUE', 'PANTANO', 'GELEIRA', 'AURORA', 'ECLIPSE',
  ],
  Lugar: [
    'PRAIA', 'BIBLIOTECA', 'ESCOLA', 'HOSPITAL', 'MERCADO', 'PADARIA',
    'FARMACIA', 'CINEMA', 'TEATRO', 'MUSEU', 'PARQUE', 'PRACA', 'IGREJA',
    'CASTELO', 'FAZENDA', 'CIDADE', 'ALDEIA', 'PORTO', 'AEROPORTO',
    'ESTACAO', 'PONTE', 'TORRE', 'FAROL', 'HOTEL', 'RESTAURANTE',
    'SHOPPING', 'ESTADIO', 'ACADEMIA', 'OFICINA', 'CORREIO', 'BANCO',
    'DELEGACIA', 'QUARTEL', 'UNIVERSIDADE', 'CRECHE', 'ASILO', 'CEMITERIO',
    'ZOOLOGICO', 'AQUARIO', 'CIRCO',
  ],
  'Profissão': [
    'BOMBEIRO', 'PROFESSOR', 'MEDICO', 'PILOTO', 'ARTISTA', 'POLICIAL',
    'ENFERMEIRO', 'DENTISTA', 'ADVOGADO', 'ENGENHEIRO', 'ARQUITETO',
    'COZINHEIRO', 'GARCOM', 'MOTORISTA', 'MECANICO', 'ELETRICISTA',
    'ENCANADOR', 'PEDREIRO', 'CARPINTEIRO', 'FAZENDEIRO', 'PESCADOR',
    'MARINHEIRO', 'ASTRONAUTA', 'CIENTISTA', 'JORNALISTA', 'FOTOGRAFO',
    'MUSICO', 'CANTOR', 'ATOR', 'DANCARINO', 'ESCRITOR', 'POETA',
    'PINTOR', 'ESCULTOR', 'JUIZ', 'PREFEITO', 'VEREADOR', 'DEPUTADO',
    'SENADOR', 'PRESIDENTE',
  ],
  Esporte: [
    'FUTEBOL', 'VOLEI', 'BASQUETE', 'TENIS', 'NATACAO', 'CICLISMO',
    'CORRIDA', 'MARATONA', 'BOXE', 'JUDO', 'KARATE', 'ESGRIMA', 'GOLFE',
    'SURFE', 'SKATE', 'PATINS', 'ESQUI', 'REMO', 'VELA', 'MERGULHO',
    'ESCALADA', 'GINASTICA', 'ATLETISMO', 'HANDEBOL', 'RUGBI', 'BEISEBOL',
    'SOFTBOL', 'BADMINTON', 'XADREZ', 'DAMAS', 'BILHAR', 'BOLICHE',
    'ARCO', 'FLECHA', 'MEDALHA', 'TROFEU', 'CAMPEAO', 'TORCIDA',
    'ARBITRO', 'GOLEIRO',
  ],
  Festa: [
    'CARNAVAL', 'ANIVERSARIO', 'CASAMENTO', 'FORMATURA', 'NATAL',
    'PASCOA', 'HALLOWEEN', 'FOGUEIRA', 'BALAO', 'CONFETE', 'SERPENTINA',
    'FANTASIA', 'MASCARA', 'DESFILE', 'BLOCO', 'SAMBA', 'FORRO',
    'QUADRILHA', 'ARRAIAL', 'PIPOCA', 'BRIGADEIRO', 'BOLO', 'VELA',
    'PRESENTE', 'SURPRESA', 'DECORACAO', 'ILUMINACAO', 'PALCO', 'SHOW',
    'CONCERTO', 'FESTIVAL', 'FEIRA', 'EXPOSICAO', 'LEILAO', 'BINGO',
    'RIFA', 'SORTEIO', 'PREMIO', 'BRINDE', 'LEMBRANCA',
  ],
  Aventura: [
    'FOGUETE', 'TESOURO', 'PIRATA', 'MAPA', 'BUSSOLA', 'MOCHILA',
    'BARRACA', 'LANTERNA', 'CORDA', 'GANCHO', 'ILHA', 'NAVIO', 'VELA',
    'ANCORA', 'LEME', 'MASTRO', 'CAVERNA', 'MISTERIO', 'ENIGMA', 'PISTA',
    'SEGREDO', 'PORTAL', 'MAGIA', 'DRAGAO', 'UNICORNIO', 'FADA', 'BRUXA',
    'FEITICO', 'POCAO', 'ESPADA', 'ESCUDO', 'ARMADURA', 'CASTELO',
    'REINO', 'PRINCESA', 'PRINCIPE', 'CAVALEIRO', 'MISSAO', 'JORNADA',
    'DESTINO',
  ],
  Transporte: [
    'CARRO', 'ONIBUS', 'CAMINHAO', 'MOTO', 'BICICLETA', 'TREM', 'METRO',
    'AVIAO', 'HELICOPTERO', 'BARCO', 'NAVIO', 'LANCHA', 'CANOA', 'JANGADA',
    'SUBMARINO', 'FOGUETE', 'BALAO', 'DIRIGIVEL', 'TRATOR', 'AMBULANCIA',
    'VIATURA', 'TAXI', 'CARROCA', 'CHARRETE', 'PATINETE', 'SKATE',
    'PATINS', 'ELEVADOR', 'ESCADA', 'TELEFERICO', 'BONDE', 'CHARRETE',
    'CARAVANA', 'EXPEDICAO', 'VIAGEM', 'ROTA', 'ESTRADA', 'RODOVIA',
    'FERROVIA', 'HIDROVIA',
  ],
  'Música': [
    'GUITARRA', 'VIOLAO', 'PIANO', 'BATERIA', 'FLAUTA', 'VIOLINO',
    'TROMPETE', 'SAXOFONE', 'CLARINETE', 'HARPA', 'BANJO', 'CAVAQUINHO',
    'PANDEIRO', 'TAMBOR', 'CHOCALHO', 'TRIANGULO', 'ACORDEAO', 'GAITA',
    'ORGÃO', 'TECLADO', 'MICROFONE', 'CAIXA', 'AMPLIFICADOR', 'FONE',
    'MELODIA', 'RITMO', 'HARMONIA', 'REFRAO', 'VERSO', 'CORO', 'ORQUESTRA',
    'BANDA', 'DUPLA', 'TRIO', 'QUARTETO', 'SOLO', 'CONCERTO', 'FESTIVAL',
    'PALCO',
  ],
}

/** Banco de palavras (sem acento, teclado A-Z), por categoria. */
export const WORDS: WordEntry[] = Object.entries(BANK).flatMap(
  ([category, words]) =>
    [...new Set(words)]
      .map((word) =>
        word
          .normalize('NFD')
          .replace(/[\u0300-\u036f]/g, '')
          .toUpperCase(),
      )
      .map((word) => ({ word, category })),
)

export type HangmanPhase = 'playing' | 'round-over'

/** Estado interno da TV — inclui a palavra secreta. Nunca sai da TV. */
export interface HangmanState {
  game: 'forca'
  round: number
  phase: HangmanPhase
  /** 1, 2 ou 3 palavras relacionadas empilhadas na TV. */
  words: string[]
  category: string
  /** Palavras já usadas nas rodadas anteriores (sem repetir). */
  usedWords: string[]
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
  /** Uma linha por palavra; letras reveladas, null = ainda escondida. */
  maskedWords: (string | null)[][]
  wordCount: number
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
    maskedWords: state.words.map((word) =>
      word
        .split('')
        .map((letter) =>
          over || state.usedLetters.includes(letter) ? letter : null,
        ),
    ),
    wordCount: state.words.length,
    usedLetters: state.usedLetters,
    wrongLetters: state.wrongLetters,
    errorsByPlayer: state.errorsByPlayer,
    maxErrors: MAX_ERRORS,
    currentPlayerId: state.currentPlayerId,
    scores: state.scores,
    lastMessage: state.lastMessage,
    winnerId: state.winnerId,
    revealedWord: over ? state.words.join(' + ') : null,
  }
}

export function isHangmanPublicState(value: unknown): value is HangmanPublicState {
  return (
    typeof value === 'object' &&
    value !== null &&
    (value as { game?: string }).game === 'forca'
  )
}

/** Cada tipo de rodada (1, 2 ou 3 palavras) tem 1/3 de chance. */
export const WORD_COUNT_CHANCE = 1 / 3

function pickWords(usedWords: string[]): { words: string[]; category: string } {
  const fresh = WORDS.filter((entry) => !usedWords.includes(entry.word))
  const pool = fresh.length >= 12 ? fresh : WORDS
  const roll = Math.random()
  const count = roll < WORD_COUNT_CHANCE ? 1 : roll < WORD_COUNT_CHANCE * 2 ? 2 : 3
  if (count > 1) {
    // Palavras relacionadas: mesma categoria, todas distintas.
    const categories = [...new Set(pool.map((entry) => entry.category))]
    const category =
      categories[Math.floor(Math.random() * categories.length)]
    const options = [...pool.filter((entry) => entry.category === category)]
    const words: string[] = []
    while (words.length < count && options.length > 0) {
      const index = Math.floor(Math.random() * options.length)
      words.push(options.splice(index, 1)[0].word)
    }
    if (words.length === count) return { words, category }
  }
  const entry = pool[Math.floor(Math.random() * pool.length)]
  return { words: [entry.word], category: entry.category }
}

export function createRound(options: {
  round: number
  players: Player[]
  scores: Record<string, number>
  currentPlayerId: string | null
  previousUsedWords?: string[]
}): HangmanState {
  const previousUsed = options.previousUsedWords ?? []
  const { words, category } = pickWords(previousUsed)
  const firstPlayer =
    options.players.find((p) => p.id === options.currentPlayerId) ??
    options.players[0]
  const doubleNote =
    words.length === 2
      ? ' Rodada dupla: duas palavras relacionadas!'
      : words.length === 3
        ? ' Rodada tripla: três palavras relacionadas!'
        : ''
  return {
    game: 'forca',
    round: options.round,
    phase: 'playing',
    words,
    category,
    usedWords: [...previousUsed, ...words],
    usedLetters: [],
    wrongLetters: [],
    wrongWordGuesses: [],
    errorsByPlayer: Object.fromEntries(options.players.map((p) => [p.id, 0])),
    currentPlayerId: firstPlayer?.id ?? null,
    scores: { ...options.scores },
    lastMessage: firstPlayer
      ? `Rodada ${options.round}!${doubleNote} Vez de ${firstPlayer.name}.`
      : `Rodada ${options.round}!${doubleNote}`,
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
  return state.words.every((word) =>
    word.split('').every((letter) => state.usedLetters.includes(letter)),
  )
}

function joinedWords(state: HangmanState): string {
  return state.words.join(' + ')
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
  action: Extract<GameAction, { type: 'guess-letter' } | { type: 'guess-word' }>,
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
      next.lastMessage += ` Todos foram enforcados! ${next.words.length > 1 ? 'As palavras eram' : 'A palavra era'} ${joinedWords(next)}.`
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

    if (next.words.some((word) => word.includes(letter))) {
      const occurrences = next.words
        .join('')
        .split('')
        .filter((l) => l === letter).length
      const points = occurrences * POINTS_PER_LETTER
      addPoints(points)
      if (isWordComplete(next)) {
        addPoints(POINTS_COMPLETING_WORD)
        next.phase = 'round-over'
        next.winnerId = playerId
        next.lastMessage = `${player.name} completou ${next.words.length > 1 ? 'as palavras' : 'a palavra'} ${joinedWords(next)}! +${POINTS_COMPLETING_WORD} de bônus. 🏆`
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
  const guessWords = action.word
    .split(/[^A-Za-zÀ-ÿ]+/)
    .map((part) => normalize(part))
    .filter(Boolean)
    .sort()
    .join('')
  if (
    guess === next.words.join('') ||
    guessWords === [...next.words].sort().join('')
  ) {
    addPoints(POINTS_WORD_GUESS)
    next.phase = 'round-over'
    next.winnerId = playerId
    next.lastMessage = `${player.name} chutou ${next.words.length > 1 ? 'as palavras' : 'a palavra inteira'}: ${joinedWords(next)}! +${POINTS_WORD_GUESS} pontos. 🏆`
  } else {
    next.wrongWordGuesses.push(guess)
    next.lastMessage = `${player.name} chutou “${guess}”… não é essa. ❌`
    registerError()
  }
  return next
}
