import type { Player } from '../lib/types'

/**
 * O Mestre / Tabu em equipes 2x2: turnos de 60s, o Mestre dá dicas sem
 * falar as 4 palavras proibidas, os Fiscais da equipe adversária veem a
 * carta e apertam TABU! (cancela a carta e -1 ponto). Acerto +1,
 * 2 pulos por turno, meta de 15 pontos. A carta ativa só vai para os
 * celulares do Mestre e dos Fiscais — nunca para a TV nem adivinhadores.
 */

export const TABU_TURN_SECONDS = 60
export const TABU_SKIPS_PER_TURN = 2
export const TABU_TARGET_POINTS = 15

export interface TabuCard {
  word: string
  forbidden: [string, string, string, string]
}

export const TABU_CARDS: TabuCard[] = [
  { word: 'Praia', forbidden: ['Areia', 'Mar', 'Sol', 'Férias'] },
  { word: 'Pizza', forbidden: ['Queijo', 'Forno', 'Massa', 'Itália'] },
  { word: 'Elefante', forbidden: ['Tromba', 'Grande', 'África', 'Cinza'] },
  { word: 'Futebol', forbidden: ['Gol', 'Bola', 'Campo', 'Jogador'] },
  { word: 'Cinema', forbidden: ['Filme', 'Pipoca', 'Tela', 'Sessão'] },
  { word: 'Avião', forbidden: ['Voar', 'Asa', 'Piloto', 'Aeroporto'] },
  { word: 'Chocolate', forbidden: ['Doce', 'Cacau', 'Barra', 'Páscoa'] },
  { word: 'Escola', forbidden: ['Professor', 'Aluno', 'Aula', 'Caderno'] },
  { word: 'Cachorro', forbidden: ['Latir', 'Coleira', 'Osso', 'Melhor amigo'] },
  { word: 'Chuva', forbidden: ['Água', 'Nuvem', 'Guarda-chuva', 'Molhar'] },
  { word: 'Bicicleta', forbidden: ['Pedal', 'Roda', 'Guidão', 'Pedalar'] },
  { word: 'Hospital', forbidden: ['Médico', 'Doente', 'Remédio', 'Enfermeira'] },
  { word: 'Natal', forbidden: ['Papai Noel', 'Presente', 'Árvore', 'Dezembro'] },
  { word: 'Guitarra', forbidden: ['Cordas', 'Rock', 'Tocar', 'Instrumento'] },
  { word: 'Montanha', forbidden: ['Alto', 'Neve', 'Escalar', 'Pico'] },
  { word: 'Sorvete', forbidden: ['Gelado', 'Casquinha', 'Verão', 'Derreter'] },
  { word: 'Telefone', forbidden: ['Ligar', 'Celular', 'Tela', 'Mensagem'] },
  { word: 'Pinguim', forbidden: ['Gelo', 'Antártida', 'Preto e branco', 'Ave'] },
  { word: 'Biblioteca', forbidden: ['Livro', 'Ler', 'Silêncio', 'Estante'] },
  { word: 'Fogueira', forbidden: ['Fogo', 'Lenha', 'Festa Junina', 'Esquentar'] },
  { word: 'Relógio', forbidden: ['Hora', 'Pulso', 'Ponteiro', 'Tempo'] },
  { word: 'Tubarão', forbidden: ['Mar', 'Dentes', 'Barbatana', 'Predador'] },
  { word: 'Aniversário', forbidden: ['Bolo', 'Parabéns', 'Vela', 'Festa'] },
  { word: 'Deserto', forbidden: ['Areia', 'Seco', 'Camelo', 'Calor'] },
  { word: 'Violão', forbidden: ['Cordas', 'Música', 'Tocar', 'Sertanejo'] },
  { word: 'Geladeira', forbidden: ['Frio', 'Cozinha', 'Comida', 'Congelar'] },
  { word: 'Astronauta', forbidden: ['Espaço', 'Foguete', 'Lua', 'Capacete'] },
  { word: 'Borboleta', forbidden: ['Asas', 'Voar', 'Lagarta', 'Colorida'] },
  { word: 'Carnaval', forbidden: ['Fantasia', 'Samba', 'Bloco', 'Fevereiro'] },
  { word: 'Espelho', forbidden: ['Reflexo', 'Vidro', 'Olhar', 'Banheiro'] },
  { word: 'Pirata', forbidden: ['Tesouro', 'Navio', 'Tapa-olho', 'Mar'] },
  { word: 'Café', forbidden: ['Preto', 'Xícara', 'Manhã', 'Cafeína'] },
  { word: 'Floresta', forbidden: ['Árvores', 'Mata', 'Verde', 'Animais'] },
  { word: 'Dentista', forbidden: ['Dente', 'Boca', 'Cadeira', 'Cárie'] },
  { word: 'Neve', forbidden: ['Branco', 'Frio', 'Inverno', 'Gelo'] },
  { word: 'Robô', forbidden: ['Metal', 'Máquina', 'Futuro', 'Programado'] },
  { word: 'Mochila', forbidden: ['Costas', 'Escola', 'Carregar', 'Alça'] },
  { word: 'Girafa', forbidden: ['Pescoço', 'Alta', 'África', 'Manchas'] },
  { word: 'Pão de queijo', forbidden: ['Minas', 'Forno', 'Queijo', 'Quentinho'] },
  { word: 'Farol', forbidden: ['Luz', 'Mar', 'Navio', 'Torre'] },
  { word: 'Tesoura', forbidden: ['Cortar', 'Papel', 'Lâmina', 'Ponta'] },
  { word: 'Vampiro', forbidden: ['Sangue', 'Morcego', 'Noite', 'Drácula'] },
  { word: 'Fazenda', forbidden: ['Vaca', 'Campo', 'Plantação', 'Interior'] },
  { word: 'Óculos', forbidden: ['Olhos', 'Lente', 'Enxergar', 'Armação'] },
  { word: 'Canguru', forbidden: ['Austrália', 'Pular', 'Bolsa', 'Filhote'] },
  { word: 'Banana', forbidden: ['Amarela', 'Macaco', 'Casca', 'Fruta'] },
  { word: 'Castelo', forbidden: ['Rei', 'Princesa', 'Torre', 'Medieval'] },
  { word: 'Chave', forbidden: ['Porta', 'Abrir', 'Fechadura', 'Metal'] },
  { word: 'Golfinho', forbidden: ['Mar', 'Inteligente', 'Pular', 'Mamífero'] },
  { word: 'Lanterna', forbidden: ['Luz', 'Escuro', 'Pilha', 'Iluminar'] },
  { word: 'Sereia', forbidden: ['Mar', 'Cauda', 'Cantar', 'Lenda'] },
  { word: 'Hambúrguer', forbidden: ['Carne', 'Pão', 'Lanche', 'Queijo'] },
  { word: 'Coruja', forbidden: ['Noite', 'Olhos grandes', 'Ave', 'Sabedoria'] },
  { word: 'Aeroporto', forbidden: ['Avião', 'Voo', 'Mala', 'Embarque'] },
  { word: 'Brigadeiro', forbidden: ['Chocolate', 'Festa', 'Granulado', 'Doce'] },
  { word: 'Tartaruga', forbidden: ['Casco', 'Lenta', 'Mar', 'Verde'] },
  { word: 'Mágico', forbidden: ['Truque', 'Cartola', 'Varinha', 'Ilusão'] },
  { word: 'Cachoeira', forbidden: ['Água', 'Queda', 'Rio', 'Natureza'] },
  { word: 'Policial', forbidden: ['Farda', 'Viatura', 'Lei', 'Prender'] },
  { word: 'Melancia', forbidden: ['Verde', 'Vermelha por dentro', 'Semente', 'Fruta'] },
]

export type TabuTeam = 'A' | 'B'

export interface TabuHistoryEntry {
  team: TabuTeam
  word: string
  result: 'correct' | 'tabu' | 'skipped' | 'timeout'
}

export interface TabuResult {
  seq: number
  kind: 'correct' | 'tabu'
  team: TabuTeam
  word: string
  playerName: string
}

export interface TabuState {
  game: 'tabu'
  round: number
  phase: 'playing' | 'round-over'
  playerIds: string[]
  teams: Record<TabuTeam, [string, string]>
  mestreIndex: Record<TabuTeam, number>
  activeTeam: TabuTeam
  turn: number
  card: TabuCard
  usedWords: string[]
  skipsLeft: number
  turnCorrect: number
  turnTabus: number
  teamScores: Record<TabuTeam, number>
  scores: Record<string, number>
  history: TabuHistoryEntry[]
  endsAt: number
  winnerTeam: TabuTeam | null
  lastResult: TabuResult | null
  lastMessage: string
}

export interface TabuPublicState {
  game: 'tabu'
  round: number
  phase: 'playing' | 'round-over'
  playerIds: string[]
  teams: Record<TabuTeam, [string, string]>
  mestreId: string
  guesserId: string
  activeTeam: TabuTeam
  turn: number
  /** Carta completa só para Mestre e Fiscais. */
  card: TabuCard | null
  skipsLeft: number
  turnCorrect: number
  turnTabus: number
  teamScores: Record<TabuTeam, number>
  scores: Record<string, number>
  history: TabuHistoryEntry[]
  endsAt: number
  winnerTeam: TabuTeam | null
  lastResult: TabuResult | null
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

export function mestreIdOf(state: TabuState): string {
  return state.teams[state.activeTeam][state.mestreIndex[state.activeTeam]]
}

export function tabuGuesserIdOf(state: TabuState): string {
  return state.teams[state.activeTeam][1 - state.mestreIndex[state.activeTeam]]
}

export function fiscalIdsOf(state: TabuState): string[] {
  return state.teams[state.activeTeam === 'A' ? 'B' : 'A']
}

function drawCard(usedWords: string[]): TabuCard {
  const pool = TABU_CARDS.filter((card) => !usedWords.includes(card.word))
  const source = pool.length > 0 ? pool : TABU_CARDS
  return source[Math.floor(Math.random() * source.length)]
}

export function createTabuMatch(options: {
  round: number
  players: Player[]
  scores: Record<string, number>
}): TabuState | null {
  const players = options.players.slice(0, 4)
  if (players.length < 4) return null
  const shuffled = shuffle(players)
  const card = drawCard([])
  return {
    game: 'tabu',
    round: options.round,
    phase: 'playing',
    playerIds: players.map((p) => p.id),
    teams: {
      A: [shuffled[0].id, shuffled[1].id],
      B: [shuffled[2].id, shuffled[3].id],
    },
    mestreIndex: { A: 0, B: 0 },
    activeTeam: 'A',
    turn: 1,
    card,
    usedWords: [card.word],
    skipsLeft: TABU_SKIPS_PER_TURN,
    turnCorrect: 0,
    turnTabus: 0,
    teamScores: { A: 0, B: 0 },
    scores: { ...options.scores },
    history: [],
    endsAt: Date.now() + TABU_TURN_SECONDS * 1000,
    winnerTeam: null,
    lastResult: null,
    lastMessage: `🚫 Equipes sorteadas! Equipe A começa: ${shuffled[0].name} é o Mestre. ${TABU_TURN_SECONDS} segundos sem falar as proibidas!`,
  }
}

export function toTabuPublicState(
  state: TabuState,
  viewerId?: string,
): TabuPublicState {
  const canSeeCard =
    viewerId !== undefined &&
    (viewerId === mestreIdOf(state) || fiscalIdsOf(state).includes(viewerId))
  return {
    game: 'tabu',
    round: state.round,
    phase: state.phase,
    playerIds: state.playerIds,
    teams: state.teams,
    mestreId: mestreIdOf(state),
    guesserId: tabuGuesserIdOf(state),
    activeTeam: state.activeTeam,
    turn: state.turn,
    card: canSeeCard && state.phase === 'playing' ? state.card : null,
    skipsLeft: state.skipsLeft,
    turnCorrect: state.turnCorrect,
    turnTabus: state.turnTabus,
    teamScores: state.teamScores,
    scores: state.scores,
    history: state.history,
    endsAt: state.endsAt,
    winnerTeam: state.winnerTeam,
    lastResult: state.lastResult,
    lastMessage: state.lastMessage,
  }
}

function nextCard(state: TabuState): Partial<TabuState> {
  const card = drawCard(state.usedWords)
  return { card, usedWords: [...state.usedWords, card.word] }
}

export function applyTabuCorrect(
  state: TabuState,
  playerId: string,
  players: Player[],
): TabuState | null {
  if (state.phase !== 'playing' || playerId !== mestreIdOf(state)) return null
  const teamScores = {
    ...state.teamScores,
    [state.activeTeam]: state.teamScores[state.activeTeam] + 1,
  }
  const scores = { ...state.scores }
  for (const id of state.teams[state.activeTeam]) {
    scores[id] = (scores[id] ?? 0) + 1
  }
  const history = [
    ...state.history,
    { team: state.activeTeam, word: state.card.word, result: 'correct' as const },
  ]
  const mestre = players.find((p) => p.id === playerId)
  const lastResult: TabuResult = {
    seq: (state.lastResult?.seq ?? 0) + 1,
    kind: 'correct',
    team: state.activeTeam,
    word: state.card.word,
    playerName: mestre?.name ?? 'Mestre',
  }
  if (teamScores[state.activeTeam] >= TABU_TARGET_POINTS) {
    return {
      ...state,
      phase: 'round-over',
      teamScores,
      scores,
      history,
      winnerTeam: state.activeTeam,
      lastResult,
      lastMessage: `🏆 A Equipe ${state.activeTeam} atingiu ${TABU_TARGET_POINTS} pontos e venceu o Tabu!`,
    }
  }
  return {
    ...state,
    ...nextCard(state),
    teamScores,
    scores,
    history,
    turnCorrect: state.turnCorrect + 1,
    lastResult,
    lastMessage: `✅ ACERTOU! Era "${state.card.word}". Equipe ${state.activeTeam} com ${teamScores[state.activeTeam]} ponto(s). Nova carta…`,
  }
}

export function applyTabuBuzz(
  state: TabuState,
  playerId: string,
  players: Player[],
): TabuState | null {
  if (state.phase !== 'playing' || !fiscalIdsOf(state).includes(playerId)) {
    return null
  }
  const fiscal = players.find((p) => p.id === playerId)
  return {
    ...state,
    ...nextCard(state),
    teamScores: {
      ...state.teamScores,
      [state.activeTeam]: state.teamScores[state.activeTeam] - 1,
    },
    history: [
      ...state.history,
      { team: state.activeTeam, word: state.card.word, result: 'tabu' as const },
    ],
    turnTabus: state.turnTabus + 1,
    lastResult: {
      seq: (state.lastResult?.seq ?? 0) + 1,
      kind: 'tabu',
      team: state.activeTeam,
      word: state.card.word,
      playerName: fiscal?.name ?? 'Fiscal',
    },
    lastMessage: `🚨 TABU! ${fiscal?.name ?? 'O Fiscal'} apertou a buzina: era "${state.card.word}". Equipe ${state.activeTeam} perde 1 ponto. Nova carta…`,
  }
}

export function applyTabuSkip(
  state: TabuState,
  playerId: string,
  players: Player[],
): TabuState | null {
  if (state.phase !== 'playing' || playerId !== mestreIdOf(state)) return null
  if (state.skipsLeft <= 0) return null
  const mestre = players.find((p) => p.id === playerId)
  return {
    ...state,
    ...nextCard(state),
    skipsLeft: state.skipsLeft - 1,
    history: [
      ...state.history,
      { team: state.activeTeam, word: state.card.word, result: 'skipped' as const },
    ],
    lastMessage: `⏭️ ${mestre?.name ?? 'O Mestre'} pulou a carta (${state.skipsLeft - 1} pulo(s) restante(s)). Nova carta…`,
  }
}

export function applyTabuEndTurn(
  state: TabuState,
  players: Player[],
  timedOut = false,
): TabuState | null {
  if (state.phase !== 'playing') return null
  const mestreIndex = {
    ...state.mestreIndex,
    [state.activeTeam]: 1 - state.mestreIndex[state.activeTeam],
  }
  const activeTeam: TabuTeam = state.activeTeam === 'A' ? 'B' : 'A'
  const card = drawCard(state.usedWords)
  const next: TabuState = {
    ...state,
    mestreIndex,
    activeTeam,
    turn: state.turn + 1,
    card,
    usedWords: [...state.usedWords, card.word],
    skipsLeft: TABU_SKIPS_PER_TURN,
    turnCorrect: 0,
    turnTabus: 0,
    endsAt: Date.now() + TABU_TURN_SECONDS * 1000,
    history: [
      ...state.history,
      {
        team: state.activeTeam,
        word: state.card.word,
        result: timedOut ? ('timeout' as const) : ('skipped' as const),
      },
    ],
    lastMessage: '',
  }
  const mestre = players.find((p) => p.id === mestreIdOf(next))
  return {
    ...next,
    lastMessage: `${timedOut ? '⏰ Tempo esgotado!' : '🏁 Turno encerrado.'} Vez da Equipe ${activeTeam}: ${mestre?.name ?? ''} é o Mestre!`,
  }
}

export function isTabuPublicState(value: unknown): value is TabuPublicState {
  return (
    typeof value === 'object' &&
    value !== null &&
    (value as { game?: unknown }).game === 'tabu'
  )
}
