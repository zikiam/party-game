export interface Player {
  id: string
  name: string
  color: string
  avatar: string
  joinedAt: number
}

export type RoomState = 'lobby' | 'started'

/**
 * connecting  -> tentando conectar
 * online      -> conectado e sincronizado
 * reconnecting-> caiu e está tentando voltar sozinho
 * not-found   -> a sala/host não foi encontrado (código errado ou TV fechada)
 * error       -> erro de conexão
 */
export type ConnStatus =
  | 'connecting'
  | 'online'
  | 'reconnecting'
  | 'not-found'
  | 'error'

/** Ação enviada pelo celular para a TV (ex.: chute de letra na Forca). */
export type GameAction =
  | { type: 'guess-letter'; letter: string }
  | { type: 'guess-word'; word: string }
  | { type: 'place-mark'; cell: number }
  | { type: 'flip-card'; card: number }
  | { type: 'fire-shot'; cell: number }
  | { type: 'place-ship'; size: number; cell: number; horizontal: boolean }
  | { type: 'remove-ship'; size: number }
  | { type: 'random-fleet' }
  | { type: 'clear-fleet' }
  | { type: 'confirm-fleet' }
  | { type: 'roll-dice' }
  | { type: 'move-pawn'; pawn: number }
  | { type: 'pass-turn' }
  | { type: 'vote-answer'; vote: 'sim' | 'nao' | 'talvez' }
  | { type: 'start-guess' }
  | { type: 'vote-guess'; correct: boolean }
  | {
      type: 'play-card'
      cardId: string
      chosenColor?: 'red' | 'blue' | 'green' | 'yellow'
      swapTargetId?: string
    }
  | { type: 'draw-card' }
  | { type: 'uno-call' }
  | { type: 'senha-correct' }
  | { type: 'senha-skip' }
  | { type: 'senha-end' }
  | { type: 'tabu-correct' }
  | { type: 'tabu-skip' }
  | { type: 'tabu-buzz' }
  | { type: 'tabu-end' }
  | { type: 'perfil-guess'; text: string }

export interface HostEvents {
  onPlayers: (players: Player[]) => void
  onStatus: (status: ConnStatus) => void
  /** Ação de um jogador conectado. A TV é a autoridade do jogo. */
  onAction?: (playerId: string, action: GameAction) => void
}

export interface PlayerEvents {
  /** Estado da sala + lista de jogadores, sempre que algo mudar. */
  onRoom: (state: RoomState, players: Player[]) => void
  onStatus: (status: ConnStatus) => void
  /** Estado público do jogo, transmitido pela TV. */
  onGame?: (game: unknown) => void
}

export interface HostSession {
  setRoomState: (state: RoomState) => void
  /** Transmite o estado público do jogo para todos os celulares. */
  broadcastGame: (game: unknown) => void
  /** Envia um estado do jogo só para um jogador (ex.: os navios dele). */
  sendGameTo: (playerId: string, game: unknown) => void
  close: () => void
}

export interface PlayerSession {
  sendAction: (action: GameAction) => void
  leave: () => void
}

/** Erro lançado quando o código de sala já está em uso (só no modo direto). */
export class RoomCodeTakenError extends Error {
  constructor() {
    super('room-code-taken')
    this.name = 'RoomCodeTakenError'
  }
}

const LETTERS = 'ABCDEFGHJKMNPQRSTUVWXYZ' // sem I, L, O: evita confusão ao digitar

export function generateRoomCode(): string {
  let code = ''
  for (let i = 0; i < 4; i++) {
    code += LETTERS[Math.floor(Math.random() * LETTERS.length)]
  }
  return code
}

export function isValidRoomCode(code: string): boolean {
  return /^[A-Za-z]{4}$/.test(code.trim())
}

export function joinUrl(code: string): string {
  const base = import.meta.env.BASE_URL || '/'
  // &v= fura o cache do celular a cada versão nova do site.
  return `${window.location.origin}${base}jogar/?sala=${code}&v=20261227s`
}
