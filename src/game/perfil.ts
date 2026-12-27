import type { Player } from '../lib/types'

/**
 * Perfil / Dicas em Cascata: carta secreta com 5 dicas graduais reveladas
 * na TV a cada 10s (ou pelo host). Acertar na dica 1 vale 5 pontos, na 2
 * vale 4, ..., na 5 vale 1. Chute exato (sem acento/caixa) pontua na hora;
 * chute diferente vai para o host aceitar ou rejeitar — rejeitado bloqueia
 * o jogador na rodada. 10 rodadas e pódio final.
 */

export const PERFIL_HINT_SECONDS = 10
export const PERFIL_TOTAL_ROUNDS = 10

export interface PerfilCard {
  category: string
  categoryEmoji: string
  answer: string
  hints: [string, string, string, string, string]
}

const C = (
  category: string,
  categoryEmoji: string,
  answer: string,
  hints: [string, string, string, string, string],
): PerfilCard => ({ category, categoryEmoji, answer, hints })

export const PERFIL_CARDS: PerfilCard[] = [
  // Pessoa / Famoso
  C('Pessoa / Famoso', '🌟', 'Silvio Santos', ['Trabalhou com comunicação a vida toda', 'Começou como camelô', 'Fundou uma emissora de TV', 'Distribuía aviõezinhos de dinheiro', '"Quem quer dinheiro?"']),
  C('Pessoa / Famoso', '🌟', 'Pelé', ['É brasileiro', 'Brilhou no esporte', 'Jogou no Santos', 'Ganhou três Copas do Mundo', 'É o Rei do Futebol']),
  C('Pessoa / Famoso', '🌟', 'Xuxa', ['Começou como modelo', 'Virou apresentadora infantil', 'Tinha as Paquitas', 'Cantava "Ilariê"', 'É a Rainha dos Baixinhos']),
  C('Pessoa / Famoso', '🌟', 'Ayrton Senna', ['É brasileiro', 'Competia em alta velocidade', 'Usava capacete amarelo', 'Foi tricampeão mundial', 'Ídolo da Fórmula 1']),
  C('Pessoa / Famoso', '🌟', 'Anitta', ['É cantora', 'Nasceu no Rio de Janeiro', 'Estourou com "Show das Poderosas"', 'Faz sucesso fora do Brasil', 'Nome artístico inspirado numa minissérie']),
  C('Pessoa / Famoso', '🌟', 'Roberto Carlos', ['É cantor', 'Fez parte da Jovem Guarda', 'Canta "Detalhes"', 'Todo fim de ano tem especial na TV', 'É o Rei da música brasileira']),
  C('Pessoa / Famoso', '🌟', 'Neymar', ['É jogador de futebol', 'Surgiu no Santos', 'Jogou no Barcelona e no PSG', 'Usa a camisa 10 da seleção', 'É o maior artilheiro da seleção brasileira']),
  C('Pessoa / Famoso', '🌟', 'Chapolin Colorado', ['É um personagem de TV', 'Usa roupa vermelha', 'Tem anteninhas na cabeça', '"Não contavam com minha astúcia"', 'É o herói mexicano atrapalhado']),
  C('Pessoa / Famoso', '🌟', 'Marta', ['É brasileira', 'Brilha no esporte', 'Joga futebol', 'Ganhou várias vezes o prêmio de melhor do mundo', 'É a Rainha do futebol feminino']),
  C('Pessoa / Famoso', '🌟', 'Papai Noel', ['Aparece uma vez por ano', 'Usa roupa vermelha', 'Tem barba branca', 'Entrega presentes', '"Ho ho ho!"']),
  // Lugar
  C('Lugar', '🗺️', 'Praia de Copacabana', ['Fica no Brasil', 'Tem areia e mar', 'Fica no Rio de Janeiro', 'Tem calçadão de ondas pretas e brancas', 'Palco do réveillon mais famoso do país']),
  C('Lugar', '🗺️', 'Cristo Redentor', ['Fica no alto', 'É um ponto turístico', 'Fica no Rio de Janeiro', 'Tem os braços abertos', 'Fica no morro do Corcovado']),
  C('Lugar', '🗺️', 'Cataratas do Iguaçu', ['É um lugar de natureza', 'Tem muita água', 'Fica na fronteira com a Argentina', 'São centenas de quedas d\'água', 'Fica em Foz do Iguaçu']),
  C('Lugar', '🗺️', 'Torre Eiffel', ['Fica na Europa', 'É feita de ferro', 'Fica em Paris', 'Tem formato de A', 'Símbolo da França']),
  C('Lugar', '🗺️', 'Amazônia', ['É enorme', 'Fica no norte do Brasil', 'É uma floresta', 'Tem o maior rio do mundo', 'É o pulmão verde do planeta']),
  C('Lugar', '🗺️', 'Estádio do Maracanã', ['Recebe multidões', 'Fica no Rio de Janeiro', 'É um estádio de futebol', 'Recebeu finais de Copa do Mundo', 'É o maior estádio do Brasil']),
  C('Lugar', '🗺️', 'Deserto do Saara', ['É um lugar quente', 'Tem muita areia', 'Fica na África', 'É o maior deserto quente do mundo', 'Tem camelos e dunas']),
  C('Lugar', '🗺️', 'Muralha da China', ['É uma construção antiga', 'É muito comprida', 'Fica na Ásia', 'Foi feita para proteger um país', 'Dá para ver do espaço, dizem']),
  C('Lugar', '🗺️', 'Fernando de Noronha', ['É um lugar de natureza', 'Fica no oceano Atlântico', 'É um arquipélago brasileiro', 'Tem praias paradisíacas', 'Tem limite de visitantes por dia']),
  C('Lugar', '🗺️', 'Pão de Açúcar', ['Fica no Rio de Janeiro', 'É um morro', 'Tem bondinho', 'Fica na entrada da Baía de Guanabara', 'O nome lembra um doce']),
  // Objeto
  C('Objeto', '🎸', 'Guarda-chuva', ['É um objeto do dia a dia', 'Abre e fecha', 'Protege da chuva', 'Tem varetas e tecido', 'Também faz sombra no sol']),
  C('Objeto', '🎸', 'Bicicleta', ['Serve para se locomover', 'Tem duas rodas', 'Precisa pedalar', 'Tem guidão e selim', 'Não usa combustível']),
  C('Objeto', '🎸', 'Geladeira', ['Fica na cozinha', 'É um eletrodoméstico', 'Mantém comida fria', 'Tem freezer', 'Abre a porta toda hora']),
  C('Objeto', '🎸', 'Violão', ['Faz som', 'Tem cordas', 'É de madeira', 'Acompanha cantores', 'Tem seis cordas']),
  C('Objeto', '🎸', 'Relógio de pulso', ['É pequeno', 'Marca o tempo', 'Vai no braço', 'Tem ponteiros ou números', 'Desperta de manhã']),
  C('Objeto', '🎸', 'Espelho', ['É feito de vidro', 'Fica no banheiro', 'Mostra seu reflexo', 'Quebra fácil', 'Sete anos de azar se quebrar']),
  C('Objeto', '🎸', 'Mochila', ['Serve para carregar coisas', 'Vai nas costas', 'Aluno usa todo dia', 'Tem alças e zíper', 'Guarda caderno e lanche']),
  C('Objeto', '🎸', 'Lanterna', ['Funciona no escuro', 'Usa pilha ou bateria', 'Produz luz', 'Ajuda quando falta energia', 'Cabe na mão']),
  C('Objeto', '🎸', 'Tesoura', ['É de metal', 'Tem duas lâminas', 'Corta papel', 'Cabeleireiro usa', 'Não pode correr com ela na mão']),
  C('Objeto', '🎸', 'Telefone celular', ['Cabe no bolso', 'Tem tela', 'Serve para ligar e mandar mensagem', 'Tem câmera e aplicativos', 'Todo mundo olha para ele o dia todo']),
  // Comida
  C('Comida', '🍕', 'Feijoada', ['É um prato brasileiro', 'É servida no almoço', 'Leva feijão preto', 'Acompanha couve e laranja', 'É o prato mais famoso do Brasil']),
  C('Comida', '🍕', 'Brigadeiro', ['É um doce', 'Vai em festa de aniversário', 'É feito com chocolate', 'Tem granulado por fora', 'É enrolado em bolinhas']),
  C('Comida', '🍕', 'Pizza', ['É redonda', 'Veio da Itália', 'Tem massa e queijo', 'Vem em fatias', 'Sexta à noite pede uma']),
  C('Comida', '🍕', 'Pão de queijo', ['É um quitute brasileiro', 'Veio de Minas Gerais', 'É feito com polvilho', 'Vai ao forno', 'Combina com café']),
  C('Comida', '🍕', 'Açaí', ['É uma fruta', 'Vem da Amazônia', 'É roxo', 'Come-se gelado na tigela', 'Combina com banana e granola']),
  C('Comida', '🍕', 'Coxinha', ['É um salgado de festa', 'É frito', 'Tem formato de gota', 'É recheado com frango', 'Combina com refrigerante']),
  C('Comida', '🍕', 'Churrasco', ['É feito na brasa', 'Reúne a família no domingo', 'Tem carne assada', 'Acompanha vinagrete e farofa', 'O gaúcho adora']),
  C('Comida', '🍕', 'Sorvete', ['É gelado', 'Derrete no calor', 'Tem vários sabores', 'Vai na casquinha', 'Criança adora no verão']),
  C('Comida', '🍕', 'Bolo de cenoura', ['É um bolo', 'Leva um legume na massa', 'É laranja por dentro', 'Tem cobertura de chocolate', 'Clássico do café da tarde']),
  C('Comida', '🍕', 'Tapioca', ['É feita de mandioca', 'É típica do Nordeste', 'É uma massa branca na frigideira', 'Pode ser doce ou salgada', 'Não leva glúten']),
  // Filme / Cultura
  C('Filme / Cultura', '🎬', 'Harry Potter', ['É uma história famosa', 'Tem magia', 'O herói usa óculos', 'Estuda em Hogwarts', 'Tem uma cicatriz na testa']),
  C('Filme / Cultura', '🎬', 'Homem-Aranha', ['É um super-herói', 'Usa roupa vermelha e azul', 'Solta teias', 'Escala paredes', 'Seu nome é Peter Parker']),
  C('Filme / Cultura', '🎬', 'Bob Esponja', ['É um desenho animado', 'Mora no fundo do mar', 'É amarelo e quadrado', 'Trabalha no Siri Cascudo', 'Seu melhor amigo é o Patrick']),
  C('Filme / Cultura', '🎬', 'Turma da Mônica', ['É história em quadrinhos brasileira', 'Criada por Mauricio de Sousa', 'Tem um coelho azul', 'O Cebolinha troca o R pelo L', 'A protagonista usa vestido vermelho']),
  C('Filme / Cultura', '🎬', 'Chaves', ['É um seriado de TV', 'Veio do México', 'O protagonista mora num barril', '"Foi sem querer querendo"', 'Tem o Seu Madruga e a Dona Florinda']),
  C('Filme / Cultura', '🎬', 'Batman', ['É um super-herói', 'Usa capa preta', 'Não tem superpoderes', 'Mora em Gotham', 'Seu parceiro é o Robin']),
  C('Filme / Cultura', '🎬', 'Frozen', ['É um filme de animação', 'Tem neve e gelo', 'Tem duas irmãs princesas', 'Tem o boneco Olaf', '"Livre estou"']),
  C('Filme / Cultura', '🎬', 'Sítio do Picapau Amarelo', ['É uma obra brasileira', 'Escrita por Monteiro Lobato', 'Tem uma boneca de pano falante', 'A Emília é a estrela', 'Tem a Dona Benta e o Visconde']),
  C('Filme / Cultura', '🎬', 'Rei Leão', ['É um filme de animação', 'Se passa na savana', 'O herói é um filhote', '"Hakuna Matata"', 'Simba é o protagonista']),
  C('Filme / Cultura', '🎬', 'Carnaval', ['É uma festa brasileira', 'Acontece em fevereiro ou março', 'Tem fantasia e samba', 'Tem desfile de escolas', 'É a maior festa popular do Brasil']),
]

export interface PerfilState {
  game: 'perfil'
  round: number
  phase: 'playing' | 'validating' | 'round-over' | 'finished'
  playerIds: string[]
  card: PerfilCard
  usedAnswers: string[]
  hintsRevealed: number
  endsAt: number
  blockedIds: string[]
  pendingGuess: { playerId: string; text: string } | null
  roundWinnerId: string | null
  roundPoints: number
  scores: Record<string, number>
  winnerId: string | null
  lastMessage: string
}

export interface PerfilPublicState {
  game: 'perfil'
  round: number
  totalRounds: number
  phase: PerfilState['phase']
  playerIds: string[]
  category: string
  categoryEmoji: string
  hints: string[]
  hintsRevealed: number
  pointsNow: number
  endsAt: number
  blockedIds: string[]
  pendingGuess: { playerId: string; text: string } | null
  /** Resposta só quando a rodada acaba. */
  answer: string | null
  roundWinnerId: string | null
  roundPoints: number
  scores: Record<string, number>
  winnerId: string | null
  lastMessage: string
}

/**
 * Apelidos aceitos como acerto automático: o chute natural ("Copacabana",
 * "Maracanã", "celular") pontua na hora, sem cair na validação do host.
 * Chave = resposta da carta; valores = formas aceitas além da resposta.
 */
export const PERFIL_ALIASES: Record<string, string[]> = {
  'Silvio Santos': ['Silvio'],
  'Ayrton Senna': ['Senna'],
  'Chapolin Colorado': ['Chapolin'],
  'Praia de Copacabana': ['Copacabana'],
  'Cataratas do Iguaçu': ['Iguaçu', 'Cataratas'],
  'Estádio do Maracanã': ['Maracanã'],
  'Deserto do Saara': ['Saara'],
  'Muralha da China': ['Muralha'],
  'Fernando de Noronha': ['Noronha'],
  'Relógio de pulso': ['Relógio'],
  'Telefone celular': ['Celular', 'Telefone'],
  'Turma da Mônica': ['Mônica'],
  'Sítio do Picapau Amarelo': ['Picapau Amarelo', 'Sítio'],
}

export function normalizeGuess(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/^(o|a|os|as|um|uma)\s+/, '')
    .replace(/[^a-z0-9 ]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
}

function drawCard(usedAnswers: string[]): PerfilCard {
  const pool = PERFIL_CARDS.filter((card) => !usedAnswers.includes(card.answer))
  const source = pool.length > 0 ? pool : PERFIL_CARDS
  return source[Math.floor(Math.random() * source.length)]
}

export function createPerfilRound(options: {
  round: number
  players: Player[]
  scores: Record<string, number>
  usedAnswers?: string[]
}): PerfilState | null {
  if (options.players.length < 2) return null
  const used = options.usedAnswers ?? []
  const card = drawCard(used)
  return {
    game: 'perfil',
    round: options.round,
    phase: 'playing',
    playerIds: options.players.map((p) => p.id),
    card,
    usedAnswers: [...used, card.answer],
    hintsRevealed: 1,
    endsAt: Date.now() + PERFIL_HINT_SECONDS * 1000,
    blockedIds: [],
    pendingGuess: null,
    roundWinnerId: null,
    roundPoints: 0,
    scores: { ...options.scores },
    winnerId: null,
    lastMessage: `🃏 Rodada ${options.round} de ${PERFIL_TOTAL_ROUNDS}! Categoria: ${card.categoryEmoji} ${card.category}. Dica 1 valendo 5 pontos…`,
  }
}

export function pointsForHint(hintsRevealed: number): number {
  return 6 - hintsRevealed
}

export function toPerfilPublicState(state: PerfilState): PerfilPublicState {
  const over = state.phase === 'round-over' || state.phase === 'finished'
  return {
    game: 'perfil',
    round: state.round,
    totalRounds: PERFIL_TOTAL_ROUNDS,
    phase: state.phase,
    playerIds: state.playerIds,
    category: state.card.category,
    categoryEmoji: state.card.categoryEmoji,
    hints: state.card.hints.slice(0, state.hintsRevealed),
    hintsRevealed: state.hintsRevealed,
    pointsNow: pointsForHint(state.hintsRevealed),
    endsAt: state.endsAt,
    blockedIds: state.blockedIds,
    pendingGuess: state.pendingGuess,
    answer: over ? state.card.answer : null,
    roundWinnerId: state.roundWinnerId,
    roundPoints: state.roundPoints,
    scores: state.scores,
    winnerId: state.winnerId,
    lastMessage: state.lastMessage,
  }
}

function finishRound(
  state: PerfilState,
  winnerId: string | null,
  players: Player[],
  message: string,
): PerfilState {
  const points = winnerId ? pointsForHint(state.hintsRevealed) : 0
  const scores = winnerId
    ? { ...state.scores, [winnerId]: (state.scores[winnerId] ?? 0) + points }
    : state.scores
  const finished = state.round >= PERFIL_TOTAL_ROUNDS
  let champion: string | null = null
  if (finished) {
    const best = Math.max(...state.playerIds.map((id) => scores[id] ?? 0))
    const winners = state.playerIds.filter((id) => (scores[id] ?? 0) === best)
    champion = winners.length === 1 ? winners[0] : null
  }
  const championName = players.find((p) => p.id === champion)?.name
  return {
    ...state,
    phase: finished ? 'finished' : 'round-over',
    pendingGuess: null,
    roundWinnerId: winnerId,
    roundPoints: points,
    scores,
    winnerId: champion,
    lastMessage: finished
      ? `${message} 🏆 Fim de jogo! ${championName ? `${championName} é o campeão` : 'Empate no topo'} do Perfil!`
      : message,
  }
}

export function applyPerfilGuess(
  state: PerfilState,
  playerId: string,
  text: string,
  players: Player[],
): PerfilState | null {
  if (state.phase !== 'playing') return null
  if (!state.playerIds.includes(playerId) || state.blockedIds.includes(playerId)) {
    return null
  }
  const guess = text.trim()
  if (!guess) return null
  const player = players.find((p) => p.id === playerId)
  const accepted = [state.card.answer, ...(PERFIL_ALIASES[state.card.answer] ?? [])]
  if (accepted.some((form) => normalizeGuess(guess) === normalizeGuess(form))) {
    return finishRound(
      state,
      playerId,
      players,
      `🎉 ${player?.name ?? 'Jogador'} acertou: é ${state.card.answer}! +${pointsForHint(state.hintsRevealed)} pontos (dica ${state.hintsRevealed}).`,
    )
  }
  return {
    ...state,
    phase: 'validating',
    pendingGuess: { playerId, text: guess },
    lastMessage: `🤔 ${player?.name ?? 'Jogador'} chutou "${guess}". Host, valeu?`,
  }
}

export function applyPerfilValidate(
  state: PerfilState,
  accept: boolean,
  players: Player[],
): PerfilState | null {
  if (state.phase !== 'validating' || !state.pendingGuess) return null
  const { playerId, text } = state.pendingGuess
  const player = players.find((p) => p.id === playerId)
  if (accept) {
    return finishRound(
      state,
      playerId,
      players,
      `🎉 O host aceitou "${text}": é ${state.card.answer}! ${player?.name ?? 'Jogador'} ganha +${pointsForHint(state.hintsRevealed)} pontos.`,
    )
  }
  const blockedIds = [...state.blockedIds, playerId]
  const next: PerfilState = {
    ...state,
    phase: 'playing',
    pendingGuess: null,
    blockedIds,
    endsAt: Date.now() + PERFIL_HINT_SECONDS * 1000,
    lastMessage: `❌ "${text}" não valeu! ${player?.name ?? 'Jogador'} está bloqueado nesta rodada.`,
  }
  if (blockedIds.length >= state.playerIds.length) {
    return finishRound(
      next,
      null,
      players,
      `🚫 Todo mundo bloqueado! Era ${state.card.answer}. Ninguém pontuou.`,
    )
  }
  return next
}

export function applyPerfilNextHint(
  state: PerfilState,
  players: Player[],
): PerfilState | null {
  if (state.phase !== 'playing') return null
  if (state.hintsRevealed >= 5) {
    return finishRound(
      state,
      null,
      players,
      `⏰ Acabaram as dicas! Era ${state.card.answer}. Ninguém pontuou.`,
    )
  }
  const hintsRevealed = state.hintsRevealed + 1
  return {
    ...state,
    hintsRevealed,
    endsAt: Date.now() + PERFIL_HINT_SECONDS * 1000,
    lastMessage: `💡 Dica ${hintsRevealed} revelada! Agora vale ${pointsForHint(hintsRevealed)} ponto(s).`,
  }
}

export function isPerfilPublicState(value: unknown): value is PerfilPublicState {
  return (
    typeof value === 'object' &&
    value !== null &&
    (value as { game?: unknown }).game === 'perfil'
  )
}
