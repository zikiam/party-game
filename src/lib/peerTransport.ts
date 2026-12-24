import Peer, { type DataConnection } from 'peerjs'
import {
  RoomCodeTakenError,
  type GameAction,
  type HostEvents,
  type HostSession,
  type Player,
  type PlayerEvents,
  type PlayerSession,
  type RoomState,
} from './types'

/**
 * Transporte direto (WebRTC via PeerJS), usado quando o Supabase não está
 * configurado. A TV vira o "servidor" da sala: o id dela na rede é
 * derivado do código, então o celular só precisa do código para achá-la.
 * Funciona sem conta, sem servidor próprio e com latência mínima —
 * ideal para todo mundo na mesma sala/Wi-Fi.
 */

const PEER_PREFIX = 'maiki-party-v1-'
const hostPeerId = (code: string) => `${PEER_PREFIX}${code.toLowerCase()}`

type HostMessage =
  | { type: 'welcome' | 'room'; state: RoomState; players: Player[]; game: unknown }
  | { type: 'game'; game: unknown }
  | { type: 'pong' }

type PlayerMessage =
  | { type: 'join'; player: Player }
  | { type: 'action'; action: GameAction }
  | { type: 'leave' }
  | { type: 'ping' }

export function createPeerHost(code: string, events: HostEvents): Promise<HostSession> {
  return new Promise((resolve, reject) => {
    const peer = new Peer(hostPeerId(code))
    const players = new Map<string, Player>()
    const conns = new Map<string, DataConnection>()
    const lastSeen = new Map<string, number>()
    let roomState: RoomState = 'lobby'
    let lastGame: unknown = null
    let settled = false
    let closed = false

    const roster = () =>
      [...players.values()].sort((a, b) => a.joinedAt - b.joinedAt)

    const broadcast = () => {
      const msg: HostMessage = {
        type: 'room',
        state: roomState,
        players: roster(),
        game: lastGame,
      }
      for (const conn of conns.values()) if (conn.open) conn.send(msg)
      events.onPlayers(roster())
    }

    const dropPlayer = (playerId: string) => {
      if (!players.has(playerId) && !conns.has(playerId)) return
      players.delete(playerId)
      lastSeen.delete(playerId)
      const conn = conns.get(playerId)
      conns.delete(playerId)
      try {
        conn?.close()
      } catch {
        /* já fechada */
      }
      broadcast()
    }

    // Celular que some sem avisar (fechou o navegador, perdeu o Wi-Fi)
    // para de mandar ping e é removido da lista.
    const sweeper = window.setInterval(() => {
      const now = Date.now()
      for (const [id, seen] of lastSeen) {
        if (now - seen > 15000) dropPlayer(id)
      }
    }, 5000)

    peer.on('open', () => {
      if (closed) return
      settled = true
      events.onStatus('online')
      resolve({
        setRoomState(state) {
          roomState = state
          broadcast()
        },
        broadcastGame(game) {
          lastGame = game
          const msg: HostMessage = { type: 'game', game }
          for (const conn of conns.values()) if (conn.open) conn.send(msg)
        },
        sendGameTo(playerId, game) {
          const conn = conns.get(playerId)
          if (conn?.open) conn.send({ type: 'game', game } satisfies HostMessage)
        },
        close() {
          closed = true
          window.clearInterval(sweeper)
          for (const conn of conns.values()) conn.close()
          peer.destroy()
        },
      })
    })

    peer.on('connection', (conn) => {
      let playerId: string | null = null

      conn.on('data', (raw) => {
        const msg = raw as PlayerMessage
        if (msg.type === 'join' && msg.player?.id) {
          playerId = msg.player.id
          // Reconexão do mesmo jogador substitui a conexão antiga.
          const old = conns.get(playerId)
          if (old && old !== conn) old.close()
          players.set(playerId, msg.player)
          conns.set(playerId, conn)
          lastSeen.set(playerId, Date.now())
          const welcome: HostMessage = {
            type: 'welcome',
            state: roomState,
            players: roster(),
            game: lastGame,
          }
          conn.send(welcome)
          broadcast()
        } else if (msg.type === 'action' && playerId) {
          lastSeen.set(playerId, Date.now())
          events.onAction?.(playerId, msg.action)
        } else if (msg.type === 'ping' && playerId) {
          lastSeen.set(playerId, Date.now())
          conn.send({ type: 'pong' } satisfies HostMessage)
        } else if (msg.type === 'leave' && playerId) {
          dropPlayer(playerId)
        }
      })

      conn.on('close', () => {
        if (playerId && conns.get(playerId) === conn) dropPlayer(playerId)
      })
      conn.on('error', () => {
        if (playerId && conns.get(playerId) === conn) dropPlayer(playerId)
      })
    })

    peer.on('disconnected', () => {
      if (!closed) {
        events.onStatus('reconnecting')
        peer.reconnect()
      }
    })

    peer.on('error', (err) => {
      if (closed) return
      if (err.type === 'unavailable-id') {
        window.clearInterval(sweeper)
        peer.destroy()
        if (!settled) reject(new RoomCodeTakenError())
      } else if (!settled) {
        settled = true
        reject(err)
      } else {
        events.onStatus('reconnecting')
      }
    })

    events.onStatus('connecting')
  })
}

export function joinPeerRoom(
  code: string,
  player: Player,
  events: PlayerEvents,
): PlayerSession {
  let closed = false
  let welcomed = false
  let peer: Peer | null = null
  let conn: DataConnection | null = null
  let pingTimer: number | undefined
  let retryTimer: number | undefined
  let attempts = 0

  const cleanupConn = () => {
    window.clearInterval(pingTimer)
    try {
      conn?.close()
    } catch {
      /* já fechada */
    }
    conn = null
  }

  const scheduleRetry = () => {
    if (closed) return
    attempts += 1
    // Depois de algumas tentativas sem achar a TV, avisa que a sala
    // não foi encontrada — mas continua tentando em segundo plano.
    events.onStatus(welcomed || attempts < 3 ? 'reconnecting' : 'not-found')
    window.clearTimeout(retryTimer)
    retryTimer = window.setTimeout(connect, 2500)
  }

  function connect() {
    if (closed) return
    cleanupConn()
    peer?.destroy()
    peer = new Peer()

    peer.on('open', () => {
      if (closed || !peer) return
      conn = peer.connect(hostPeerId(code), { reliable: true })

      conn.on('open', () => {
        conn?.send({ type: 'join', player } satisfies PlayerMessage)
        window.clearInterval(pingTimer)
        pingTimer = window.setInterval(() => {
          conn?.send({ type: 'ping' } satisfies PlayerMessage)
        }, 4000)
      })

      conn.on('data', (raw) => {
        const msg = raw as HostMessage
        if (msg.type === 'welcome' || msg.type === 'room') {
          welcomed = true
          attempts = 0
          events.onStatus('online')
          events.onRoom(msg.state, msg.players)
          events.onGame?.(msg.game)
        } else if (msg.type === 'game') {
          events.onGame?.(msg.game)
        }
      })

      conn.on('close', () => {
        if (!closed) scheduleRetry()
      })
      conn.on('error', () => {
        if (!closed) scheduleRetry()
      })
    })

    peer.on('error', (err) => {
      if (closed) return
      // 'peer-unavailable' = nenhuma TV com esse código (ainda).
      if (err.type === 'peer-unavailable' || err.type === 'network' || err.type === 'server-error') {
        scheduleRetry()
      } else {
        events.onStatus('error')
        scheduleRetry()
      }
    })

    peer.on('disconnected', () => {
      if (!closed) peer?.reconnect()
    })
  }

  events.onStatus('connecting')
  connect()

  return {
    sendAction(action) {
      try {
        conn?.send({ type: 'action', action } satisfies PlayerMessage)
      } catch {
        /* conexão caiu: a reconexão automática cuida do resto */
      }
    },
    leave() {
      closed = true
      window.clearTimeout(retryTimer)
      try {
        conn?.send({ type: 'leave' } satisfies PlayerMessage)
      } catch {
        /* conexão já caiu */
      }
      cleanupConn()
      peer?.destroy()
    },
  }
}
