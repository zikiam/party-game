import type { Player } from '../lib/types'

/**
 * Uno para 2 a 6 jogadores. Baralho clássico de 108 cartas + 2 cartas
 * "Trocar as Mãos". +2/+4 acumulam: o próximo pode empilhar outro +2/+4,
 * exceto que um +2 só acumula sobre um +4 se a cor ativa for a cor do +2.
 * Quem não acumula compra o total e continua na vez: pode jogar uma
 * carta, ou comprar mais 1 carta para aí poder passar. Sem carta
 * jogável, compra 1 e escolhe jogar ou
 * passar; comprar é opção em toda rodada e o passar só habilita
 * depois de comprar uma carta nesta vez.
 * Quem fica com 1 carta precisa marcar UNO (botão só com 1 carta);
 * a punição de +2 só cai se o próximo jogador terminar a jogada e
 * o UNO ainda não tiver sido marcado.
 * Trocar as Mãos: escolhe
 * a cor ativa e um jogador para trocar de mão inteira.
 */

export type UnoColor = 'red' | 'blue' | 'green' | 'yellow'
export type UnoKind =
  | 'number'
  | 'skip'
  | 'reverse'
  | 'draw2'
  | 'wild'
  | 'draw4'
  | 'swap'

export interface UnoCard {
  id: string
  color: UnoColor | 'wild'
  kind: UnoKind
  value: number | null
}

export const UNO_COLORS: { id: UnoColor; name: string; hex: string }[] = [
  { id: 'red', name: 'Vermelho', hex: '#e5484d' },
  { id: 'blue', name: 'Azul', hex: '#3e7bfa' },
  { id: 'green', name: 'Verde', hex: '#30a46c' },
  { id: 'yellow', name: 'Amarelo', hex: '#f5b301' },
]

export function colorName(color: UnoColor): string {
  return UNO_COLORS.find((c) => c.id === color)?.name ?? color
}

export function cardLabel(card: UnoCard): string {
  switch (card.kind) {
    case 'number':
      return String(card.value)
    case 'skip':
      return '⊘'
    case 'reverse':
      return '⇄'
    case 'draw2':
      return '+2'
    case 'wild':
      return '🌈'
    case 'draw4':
      return '+4'
    case 'swap':
      return '🔀'
  }
}

export function cardDescription(card: UnoCard): string {
  const color = card.color === 'wild' ? '' : `${colorName(card.color)} `
  switch (card.kind) {
    case 'number':
      return `${color}${card.value}`
    case 'skip':
      return `${color}Pular`
    case 'reverse':
      return `${color}Inverter`
    case 'draw2':
      return `${color}+2`
    case 'wild':
      return 'Coringa'
    case 'draw4':
      return 'Coringa +4'
    case 'swap':
      return 'Trocar as Mãos'
  }
}

let cardSeq = 0
function makeCard(color: UnoCard['color'], kind: UnoKind, value: number | null = null): UnoCard {
  cardSeq += 1
  return { id: `uno-${cardSeq}`, color, kind, value }
}

export function buildUnoDeck(): UnoCard[] {
  const deck: UnoCard[] = []
  for (const { id: color } of UNO_COLORS) {
    deck.push(makeCard(color, 'number', 0))
    for (let value = 1; value <= 9; value++) {
      deck.push(makeCard(color, 'number', value))
      deck.push(makeCard(color, 'number', value))
    }
    for (const kind of ['skip', 'reverse', 'draw2'] as const) {
      deck.push(makeCard(color, kind))
      deck.push(makeCard(color, kind))
    }
  }
  for (let i = 0; i < 4; i++) deck.push(makeCard('wild', 'wild'))
  for (let i = 0; i < 4; i++) deck.push(makeCard('wild', 'draw4'))
  for (let i = 0; i < 2; i++) deck.push(makeCard('wild', 'swap'))
  return deck
}

function shuffle<T>(list: T[]): T[] {
  const copy = [...list]
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[copy[i], copy[j]] = [copy[j], copy[i]]
  }
  return copy
}

export interface UnoState {
  game: 'uno'
  round: number
  phase: 'playing' | 'round-over'
  playerIds: string[]
  hands: Record<string, UnoCard[]>
  deck: UnoCard[]
  discard: UnoCard[]
  activeColor: UnoColor
  direction: 1 | -1
  currentPlayerId: string
  starterId: string
  /** Total acumulado de compra aguardando o jogador da vez. */
  pendingDraw: number
  /** Última carta de compra empilhada (regra do +2 sobre +4). */
  pendingKind: 'draw2' | 'draw4' | null
  /** Já comprou nesta vez (acumulado ou +1): pode jogar ou passar. */
  drawnCardId: string | null
  /** Quem já marcou UNO estando com 1 carta. */
  unoCalledIds: string[]
  /** Quem está com 1 carta sem marcar, aguardando o próximo terminar. */
  unoRisks: { playerId: string; afterPlayerId: string; createdSeq: number }[]
  turnSeq: number
  /** Última marcação de UNO, para a arte na TV (seq evita repetir). */
  unoCallArt: { seq: number; playerId: string } | null
  scores: Record<string, number>
  winnerId: string | null
  lastMessage: string
}

export interface UnoPublicState {
  game: 'uno'
  round: number
  phase: 'playing' | 'round-over'
  playerIds: string[]
  /** Só a mão de quem recebe; os outros vão só na contagem. */
  myHand: UnoCard[]
  handCounts: Record<string, number>
  deckCount: number
  discardTop: UnoCard
  activeColor: UnoColor
  direction: 1 | -1
  currentPlayerId: string
  pendingDraw: number
  pendingKind: 'draw2' | 'draw4' | null
  drawnCardId: string | null
  unoCalledIds: string[]
  unoRisks: { playerId: string; afterPlayerId: string; createdSeq: number }[]
  unoCallArt: { seq: number; playerId: string } | null
  scores: Record<string, number>
  winnerId: string | null
  lastMessage: string
}

export function createUnoMatch(options: {
  round: number
  players: Player[]
  scores: Record<string, number>
  starterId: string | null
}): UnoState | null {
  const players = options.players.slice(0, 6)
  if (players.length < 2) return null
  let deck = shuffle(buildUnoDeck())
  const hands: Record<string, UnoCard[]> = {}
  for (const player of players) {
    hands[player.id] = deck.slice(0, 7)
    deck = deck.slice(7)
  }
  // Carta inicial sempre numérica, para a rodada começar limpa.
  let startIndex = deck.findIndex((card) => card.kind === 'number')
  if (startIndex < 0) startIndex = 0
  const [startCard] = deck.splice(startIndex, 1)
  const starter = players.find((p) => p.id === options.starterId) ?? players[0]
  return {
    game: 'uno',
    round: options.round,
    phase: 'playing',
    playerIds: players.map((p) => p.id),
    hands,
    deck,
    discard: [startCard],
    activeColor: startCard.color as UnoColor,
    direction: 1,
    currentPlayerId: starter.id,
    starterId: starter.id,
    pendingDraw: 0,
    pendingKind: null,
    drawnCardId: null,
    unoCalledIds: [],
    unoRisks: [],
    turnSeq: 0,
    unoCallArt: null,
    scores: { ...options.scores },
    winnerId: null,
    lastMessage: `Rodada ${options.round}! 🃏 ${starter.name} começa. Cor ativa: ${colorName(startCard.color as UnoColor)}.`,
  }
}

export function toUnoPublicState(state: UnoState, viewerId?: string): UnoPublicState {
  return {
    game: 'uno',
    round: state.round,
    phase: state.phase,
    playerIds: state.playerIds,
    myHand: viewerId ? (state.hands[viewerId] ?? []) : [],
    handCounts: Object.fromEntries(
      state.playerIds.map((id) => [id, state.hands[id]?.length ?? 0]),
    ),
    deckCount: state.deck.length,
    discardTop: state.discard[state.discard.length - 1],
    activeColor: state.activeColor,
    direction: state.direction,
    currentPlayerId: state.currentPlayerId,
    pendingDraw: state.pendingDraw,
    pendingKind: state.pendingKind,
    drawnCardId:
      viewerId === state.currentPlayerId ? state.drawnCardId : null,
    unoCalledIds: state.unoCalledIds,
    unoRisks: state.unoRisks,
    unoCallArt: state.unoCallArt,
    scores: state.scores,
    winnerId: state.winnerId,
    lastMessage: state.lastMessage,
  }
}

export function isPlayable(state: UnoState, card: UnoCard): boolean {
  if (state.pendingDraw > 0) {
    if (card.kind === 'draw4') return true
    if (card.kind === 'draw2') {
      // +2 sobre +4 só se a cor ativa for a cor do +2.
      if (state.pendingKind === 'draw4') return card.color === state.activeColor
      return true
    }
    return false
  }
  if (card.color === 'wild') return true
  if (card.color === state.activeColor) return true
  const top = state.discard[state.discard.length - 1]
  if (card.kind === 'number' && top.kind === 'number') {
    return card.value === top.value
  }
  return card.kind === top.kind && card.kind !== 'number'
}

export function playableCards(state: UnoState, playerId: string): UnoCard[] {
  const hand = state.hands[playerId] ?? []
  return hand.filter((card) => isPlayable(state, card))
}

function nextPlayerId(state: UnoState, fromId: string, steps = 1): string {
  const order = state.playerIds
  const index = order.indexOf(fromId)
  const next =
    (((index + state.direction * steps) % order.length) + order.length) %
    order.length
  return order[next]
}

function drawCards(
  state: UnoState,
  count: number,
): { drawn: UnoCard[]; deck: UnoCard[]; discard: UnoCard[] } {
  let deck = [...state.deck]
  let discard = [...state.discard]
  const drawn: UnoCard[] = []
  for (let i = 0; i < count; i++) {
    if (deck.length === 0) {
      if (discard.length <= 1) break
      const top = discard[discard.length - 1]
      deck = shuffle(discard.slice(0, -1))
      discard = [top]
    }
    drawn.push(deck[0])
    deck = deck.slice(1)
  }
  return { drawn, deck, discard }
}

function pruneUnoCalled(
  hands: Record<string, UnoCard[]>,
  called: string[],
): string[] {
  return called.filter((id) => hands[id]?.length === 1)
}

/**
 * Fim de uma jogada: resolve riscos de UNO cujo prazo era este jogador
 * terminar a jogada (punição +2 se ainda não marcou) e registra novos
 * riscos de quem ficou com 1 carta sem marcar.
 */
function endTurnUno(
  state: UnoState,
  handsIn: Record<string, UnoCard[]>,
  actorId: string,
  nextId: string,
  players: Player[],
): {
  hands: Record<string, UnoCard[]>
  deck: UnoCard[]
  discard: UnoCard[]
  unoCalledIds: string[]
  unoRisks: UnoState['unoRisks']
  turnSeq: number
  note: string
} {
  const seq = state.turnSeq + 1
  let hands = handsIn
  let deck = state.deck
  let discard = state.discard
  let note = ''
  const called = pruneUnoCalled(hands, state.unoCalledIds)
  let risks = state.unoRisks.filter(
    (risk) => hands[risk.playerId]?.length === 1 && !called.includes(risk.playerId),
  )
  const due = risks.filter(
    (risk) => risk.afterPlayerId === actorId && risk.createdSeq < seq,
  )
  for (const risk of due) {
    const { drawn, deck: nextDeck, discard: nextDiscard } = drawCards(
      { ...state, deck, discard },
      2,
    )
    deck = nextDeck
    discard = nextDiscard
    hands = {
      ...hands,
      [risk.playerId]: [...hands[risk.playerId], ...drawn],
    }
    const name =
      players.find((p) => p.id === risk.playerId)?.name ?? 'Jogador'
    note += ` 😱 ${name} não marcou UNO e comprou +${drawn.length} cartas!`
  }
  risks = risks.filter((risk) => !due.includes(risk))
  // Novos riscos: quem está com 1 carta sem marcar (quem jogou, alvo de
  // troca etc.) tem até o próximo jogador terminar a jogada para marcar.
  for (const id of state.playerIds) {
    if (
      hands[id]?.length === 1 &&
      !called.includes(id) &&
      !risks.some((risk) => risk.playerId === id)
    ) {
      risks = [...risks, { playerId: id, afterPlayerId: nextId, createdSeq: seq }]
    }
  }
  return {
    hands,
    deck,
    discard,
    unoCalledIds: pruneUnoCalled(hands, called),
    unoRisks: risks,
    turnSeq: seq,
    note,
  }
}

export function applyUnoCall(
  state: UnoState,
  playerId: string,
  players: Player[],
): UnoState | null {
  if (state.phase !== 'playing') return null
  const hand = state.hands[playerId]
  if (!hand || hand.length !== 1) return null
  if (state.unoCalledIds.includes(playerId)) return null
  const name = players.find((p) => p.id === playerId)?.name ?? 'Jogador'
  return {
    ...state,
    unoCalledIds: [...state.unoCalledIds, playerId],
    unoRisks: state.unoRisks.filter((risk) => risk.playerId !== playerId),
    unoCallArt: {
      seq: (state.unoCallArt?.seq ?? 0) + 1,
      playerId,
    },
    lastMessage: `📣 ${name} marcou UNO! Está com uma carta!`,
  }
}

export function applyUnoPlay(
  state: UnoState,
  playerId: string,
  cardId: string,
  players: Player[],
  chosenColor?: UnoColor,
  swapTargetId?: string,
): UnoState | null {
  if (state.phase !== 'playing' || state.currentPlayerId !== playerId) return null
  const hand = state.hands[playerId] ?? []
  const card = hand.find((c) => c.id === cardId)
  if (!card || !isPlayable(state, card)) return null
  const needsColor = card.color === 'wild'
  if (needsColor && !chosenColor) return null
  // Trocar as Mãos: alvo é opcional — sem alvo, só muda a cor.
  if (
    card.kind === 'swap' &&
    swapTargetId &&
    (swapTargetId === playerId || !state.playerIds.includes(swapTargetId))
  ) {
    return null
  }

  const player = players.find((p) => p.id === playerId)
  const name = player?.name ?? 'Jogador'
  let hands = {
    ...state.hands,
    [playerId]: hand.filter((c) => c.id !== cardId),
  }
  const discard = [...state.discard, card]
  const activeColor = needsColor ? chosenColor! : (card.color as UnoColor)
  let direction = state.direction
  let pendingDraw = state.pendingDraw
  let pendingKind = state.pendingKind
  let steps = 1
  let effect = ''

  if (hands[playerId].length === 0) {
    const scores = {
      ...state.scores,
      [playerId]: (state.scores[playerId] ?? 0) + 100,
    }
    return {
      ...state,
      phase: 'round-over',
      hands,
      discard,
      activeColor,
      pendingDraw: 0,
      pendingKind: null,
      drawnCardId: null,
      scores,
      winnerId: playerId,
      lastMessage: `🏆 ${name} jogou ${cardDescription(card)} e zerou a mão! UNO!`,
    }
  }

  switch (card.kind) {
    case 'skip':
      steps = 2
      effect = ' O próximo foi pulado! ⊘'
      break
    case 'reverse':
      direction = (direction * -1) as 1 | -1
      if (state.playerIds.length === 2) steps = 2
      effect =
        state.playerIds.length === 2
          ? ' Inverter com 2 jogadores: joga de novo! ⇄'
          : ' Sentido invertido! ⇄'
      break
    case 'draw2':
      pendingDraw += 2
      pendingKind = 'draw2'
      effect = ` Acumulado: comprar ${pendingDraw}!`
      break
    case 'draw4':
      pendingDraw += 4
      pendingKind = 'draw4'
      effect = ` Cor ativa: ${colorName(activeColor)}. Acumulado: comprar ${pendingDraw}!`
      break
    case 'wild':
      effect = ` Cor ativa: ${colorName(activeColor)}.`
      break
    case 'swap': {
      if (swapTargetId) {
        const target = players.find((p) => p.id === swapTargetId)
        const myHand = hands[playerId]
        hands = {
          ...hands,
          [playerId]: hands[swapTargetId],
          [swapTargetId]: myHand,
        }
        effect = ` 🔀 ${name} trocou de mão com ${target?.name ?? 'outro jogador'}! Cor ativa: ${colorName(activeColor)}.`
      } else {
        effect = ` 🔀 ${name} não trocou de mão, só mudou a cor ativa para ${colorName(activeColor)}.`
      }
      break
    }
    default:
      break
  }

  const provisional: UnoState = {
    ...state,
    hands,
    discard,
    activeColor,
    direction,
    pendingDraw,
    pendingKind,
    drawnCardId: null,
    currentPlayerId: '',
    lastMessage: '',
  }
  const nextId = nextPlayerId(provisional, playerId, steps)
  const penalty = endTurnUno(
    { ...state, discard },
    hands,
    playerId,
    nextId,
    players,
  )
  hands = penalty.hands
  const nextState: UnoState = {
    ...provisional,
    hands,
    deck: penalty.deck,
    discard: penalty.discard,
    unoCalledIds: penalty.unoCalledIds,
    unoRisks: penalty.unoRisks,
    turnSeq: penalty.turnSeq,
  }
  const next = players.find((p) => p.id === nextId)
  const unoWarning =
    hands[playerId].length === 1
      ? penalty.unoCalledIds.includes(playerId)
        ? ` 📣 ${name} está com UMA carta (UNO marcado)!`
        : ` ⚠️ ${name} está com UMA carta e ainda não marcou UNO!`
      : ''
  return {
    ...nextState,
    currentPlayerId: nextId,
    lastMessage: `${name} jogou ${cardDescription(card)}.${effect}${penalty.note}${unoWarning} Vez de ${next?.name ?? ''}.`,
  }
}

export function applyUnoDraw(
  state: UnoState,
  playerId: string,
  players: Player[],
): UnoState | null {
  if (state.phase !== 'playing' || state.currentPlayerId !== playerId) return null
  if (state.drawnCardId) return null
  const player = players.find((p) => p.id === playerId)
  const name = player?.name ?? 'Jogador'

  if (state.pendingDraw > 0) {
    // Compra o acumulado e CONTINUA na vez: pode jogar uma carta, ou
    // comprar mais 1 carta para só então poder passar.
    const { drawn, deck, discard } = drawCards(state, state.pendingDraw)
    const hands = {
      ...state.hands,
      [playerId]: [...state.hands[playerId], ...drawn],
    }
    return {
      ...state,
      hands,
      deck,
      discard,
      pendingDraw: 0,
      pendingKind: null,
      drawnCardId: null,
      unoCalledIds: pruneUnoCalled(hands, state.unoCalledIds),
      lastMessage: `${name} comprou ${drawn.length} cartas do acumulado e continua na vez: pode jogar uma carta, ou comprar 1 carta para poder passar.`,
    }
  }

  // Sem acumulado: compra 1 e escolhe jogar ou passar a vez.
  const { drawn, deck, discard } = drawCards(state, 1)
  if (drawn.length === 0) return null
  const card = drawn[0]
  const hands = {
    ...state.hands,
    [playerId]: [...state.hands[playerId], card],
  }
  const withCard: UnoState = {
    ...state,
    hands,
    deck,
    discard,
    drawnCardId: card.id,
    unoCalledIds: pruneUnoCalled(hands, state.unoCalledIds),
  }
  const canPlay = playableCards(withCard, playerId).length > 0
  return {
    ...withCard,
    lastMessage: canPlay
      ? `${name} comprou 1 carta: pode jogar ou passar a vez.`
      : `${name} comprou 1 carta e continua sem jogada: pode passar a vez.`,
  }
}

export function applyUnoPass(
  state: UnoState,
  playerId: string,
  players: Player[],
): UnoState | null {
  if (state.phase !== 'playing' || state.currentPlayerId !== playerId) return null
  // Passar só depois de comprar uma carta nesta vez (o acumulado
  // pendente também precisa ser comprado antes).
  if (state.pendingDraw > 0 || !state.drawnCardId) return null
  const player = players.find((p) => p.id === playerId)
  const name = player?.name ?? 'Jogador'
  const nextId = nextPlayerId(state, playerId)
  const penalty = endTurnUno(state, state.hands, playerId, nextId, players)
  const next = players.find((p) => p.id === nextId)
  return {
    ...state,
    hands: penalty.hands,
    deck: penalty.deck,
    discard: penalty.discard,
    unoCalledIds: penalty.unoCalledIds,
    unoRisks: penalty.unoRisks,
    turnSeq: penalty.turnSeq,
    drawnCardId: null,
    currentPlayerId: nextId,
    lastMessage: `${name} passou a vez.${penalty.note} Vez de ${next?.name ?? ''}.`,
  }
}

export function isUnoPublicState(value: unknown): value is UnoPublicState {
  return (
    typeof value === 'object' &&
    value !== null &&
    (value as { game?: unknown }).game === 'uno'
  )
}
