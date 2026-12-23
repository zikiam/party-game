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

export interface HostEvents {
  onPlayers: (players: Player[]) => void
  onStatus: (status: ConnStatus) => void
}

export interface PlayerEvents {
  /** Estado da sala + lista de jogadores, sempre que algo mudar. */
  onRoom: (state: RoomState, players: Player[]) => void
  onStatus: (status: ConnStatus) => void
}

export interface HostSession {
  setRoomState: (state: RoomState) => void
  close: () => void
}

export interface PlayerSession {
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
  return `${window.location.origin}${base}jogar/?sala=${code}`
}
