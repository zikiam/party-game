import { createClient, type RealtimeChannel, type SupabaseClient } from '@supabase/supabase-js'
import type {
  GameAction,
  HostEvents,
  HostSession,
  Player,
  PlayerEvents,
  PlayerSession,
  RoomState,
} from './types'

/**
 * Transporte via Supabase Realtime usando apenas Presence + Broadcast.
 * Não precisa de tabelas, SQL nem RLS: a sala é um canal efêmero
 * `party-room:<CODIGO>`. A TV anuncia presença como "host" (com o estado
 * da sala) e cada celular anuncia presença como "player".
 */

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const anonKey = (import.meta.env.VITE_SUPABASE_ANON_KEY ||
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY) as string | undefined

export const supabaseConfigured = Boolean(url && anonKey)

let client: SupabaseClient | null = null
function getClient(): SupabaseClient {
  if (!client) client = createClient(url!, anonKey!)
  return client
}

interface PresencePayload {
  role: 'host' | 'player'
  state?: RoomState
  player?: Player
}

function readPresence(channel: RealtimeChannel): {
  hostState: RoomState | null
  players: Player[]
} {
  const raw = channel.presenceState<PresencePayload>()
  let hostState: RoomState | null = null
  const byId = new Map<string, Player>()
  for (const entries of Object.values(raw)) {
    for (const entry of entries) {
      if (entry.role === 'host') hostState = entry.state ?? 'lobby'
      if (entry.role === 'player' && entry.player) {
        byId.set(entry.player.id, entry.player)
      }
    }
  }
  const players = [...byId.values()].sort((a, b) => a.joinedAt - b.joinedAt)
  return { hostState, players }
}

export function createSupabaseHost(code: string, events: HostEvents): HostSession {
  const supabase = getClient()
  let roomState: RoomState = 'lobby'
  let lastGame: unknown = null
  let closed = false

  const channel = supabase.channel(`party-room:${code}`, {
    config: { presence: { key: `host-${code}` }, broadcast: { self: false } },
  })

  const announce = () => {
    void channel.track({ role: 'host', state: roomState } satisfies PresencePayload)
  }
  const broadcastState = () => {
    void channel.send({
      type: 'broadcast',
      event: 'room_state',
      payload: { state: roomState },
    })
  }
  const broadcastGame = () => {
    void channel.send({
      type: 'broadcast',
      event: 'game_state',
      payload: { game: lastGame },
    })
  }

  channel
    .on('presence', { event: 'sync' }, () => {
      events.onPlayers(readPresence(channel).players)
    })
    .on('presence', { event: 'join' }, () => {
      // Alguém entrou: garante que receba o estado atual da sala e do jogo.
      broadcastState()
      if (lastGame) broadcastGame()
    })
    .on('broadcast', { event: 'state_request' }, () => {
      broadcastState()
      if (lastGame) broadcastGame()
    })
    .on('broadcast', { event: 'player_action' }, ({ payload }) => {
      const { playerId, action } = payload as {
        playerId: string
        action: GameAction
      }
      if (playerId && action) events.onAction?.(playerId, action)
    })
    .subscribe((status) => {
      if (closed) return
      if (status === 'SUBSCRIBED') {
        announce()
        events.onStatus('online')
      } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
        events.onStatus('reconnecting')
      } else if (status === 'CLOSED') {
        events.onStatus('error')
      }
    })

  events.onStatus('connecting')

  return {
    setRoomState(state) {
      roomState = state
      announce() // presença carrega o estado p/ quem entrar depois
      broadcastState() // broadcast avisa quem já está dentro, na hora
    },
    broadcastGame(game) {
      lastGame = game
      broadcastGame()
    },
    sendGameTo(playerId, game) {
      void channel.send({
        type: 'broadcast',
        event: 'game_state',
        payload: { game, targetId: playerId },
      })
    },
    close() {
      closed = true
      void supabase.removeChannel(channel)
    },
  }
}

export function joinSupabaseRoom(
  code: string,
  player: Player,
  events: PlayerEvents,
): PlayerSession {
  const supabase = getClient()
  let closed = false
  let sawHost = false
  let lastState: RoomState = 'lobby'
  let lastPlayers: Player[] = []

  const channel = supabase.channel(`party-room:${code}`, {
    config: { presence: { key: player.id }, broadcast: { self: false } },
  })

  // Se o host não aparecer em alguns segundos, o código provavelmente
  // está errado ou a TV foi fechada. Continuamos escutando mesmo assim:
  // se a TV abrir a sala depois, a conexão se completa sozinha.
  const notFoundTimer = window.setTimeout(() => {
    if (!closed && !sawHost) events.onStatus('not-found')
  }, 6000)

  channel
    .on('presence', { event: 'sync' }, () => {
      const { hostState, players } = readPresence(channel)
      lastPlayers = players
      if (hostState) {
        sawHost = true
        lastState = hostState
        events.onStatus('online')
      } else if (sawHost) {
        events.onStatus('reconnecting')
      }
      events.onRoom(lastState, lastPlayers)
    })
    .on('broadcast', { event: 'room_state' }, ({ payload }) => {
      sawHost = true
      lastState = (payload as { state: RoomState }).state
      events.onStatus('online')
      events.onRoom(lastState, lastPlayers)
    })
    .on('broadcast', { event: 'game_state' }, ({ payload }) => {
      const { game, targetId } = payload as { game: unknown; targetId?: string }
      // Estado direcionado (ex.: navios do dono) só vale para o destinatário.
      if (targetId && targetId !== player.id) return
      events.onGame?.(game)
    })
    .subscribe((status) => {
      if (closed) return
      if (status === 'SUBSCRIBED') {
        void channel.track({ role: 'player', player } satisfies PresencePayload)
        void channel.send({ type: 'broadcast', event: 'state_request', payload: {} })
      } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
        events.onStatus('reconnecting')
      }
    })

  events.onStatus('connecting')

  return {
    sendAction(action) {
      void channel.send({
        type: 'broadcast',
        event: 'player_action',
        payload: { playerId: player.id, action },
      })
    },
    leave() {
      closed = true
      window.clearTimeout(notFoundTimer)
      void channel.untrack()
      void supabase.removeChannel(channel)
    },
  }
}
