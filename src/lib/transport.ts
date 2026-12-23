import { createPeerHost, joinPeerRoom } from './peerTransport'
import {
  createSupabaseHost,
  joinSupabaseRoom,
  supabaseConfigured,
} from './supabaseTransport'
import type {
  HostEvents,
  HostSession,
  Player,
  PlayerEvents,
  PlayerSession,
} from './types'

/**
 * Ponto único de escolha do transporte:
 * - Com VITE_SUPABASE_URL + VITE_SUPABASE_ANON_KEY definidos: Supabase Realtime.
 * - Sem eles: conexão direta WebRTC (PeerJS), zero configuração.
 * As telas não sabem (nem precisam saber) qual está em uso.
 */
export const transportName = supabaseConfigured
  ? 'Supabase Realtime'
  : 'Conexão direta (WebRTC)'

export async function createHost(
  code: string,
  events: HostEvents,
): Promise<HostSession> {
  if (supabaseConfigured) return createSupabaseHost(code, events)
  return createPeerHost(code, events)
}

export function joinRoom(
  code: string,
  player: Player,
  events: PlayerEvents,
): PlayerSession {
  if (supabaseConfigured) return joinSupabaseRoom(code, player, events)
  return joinPeerRoom(code, player, events)
}
