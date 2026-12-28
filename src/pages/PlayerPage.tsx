import { useEffect, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import {
  isBattleshipPublicState,
  type BattleshipPublicState,
} from '../game/battleship'
import { isLudoState, type LudoState } from '../game/ludo'
import { isQuemPublicState, type QuemPublicState } from '../game/quem'
import { isUnoPublicState, type UnoPublicState } from '../game/uno'
import { isSenhaPublicState, type SenhaPublicState } from '../game/senha'
import { isTabuPublicState, type TabuPublicState } from '../game/tabu'
import { isPerfilPublicState, type PerfilPublicState } from '../game/perfil'
import { isSerpentesState, type SerpentesState } from '../game/serpentes'
import {
  isHangmanPublicState,
  type HangmanPublicState,
} from '../game/hangman'
import {
  isMemoryPublicState,
  type MemoryPublicState,
} from '../game/memory'
import {
  isTicTacToePublicState,
  type TicTacToePublicState,
} from '../game/tictactoe'
import { joinRoom } from '../lib/transport'
import BattleshipPhone from './BattleshipPhone'
import HangmanPhone from './HangmanPhone'
import LudoPhone from './LudoPhone'
import QuemPhone from './QuemPhone'
import UnoPhone from './UnoPhone'
import SenhaPhone from './SenhaPhone'
import TabuPhone from './TabuPhone'
import PerfilPhone from './PerfilPhone'
import SerpentesPhone from './SerpentesPhone'
import MemoryPhone from './MemoryPhone'
import TicTacToePhone from './TicTacToePhone'
import {
  isValidRoomCode,
  type ConnStatus,
  type Player,
  type PlayerSession,
  type RoomState,
} from '../lib/types'

const AVATARS = ['😈', '🤖', '👻', '😎', '🐶', '🐱', '🐻', '🦁', '🐼', '🐯', '🦅', '🦄', '😇', '🥷', '🚀']
const COLORS = [
  '#ff5d8f',
  '#ffb340',
  '#ffd93d',
  '#6bcb77',
  '#4cc9f0',
  '#4361ee',
  '#9b5de5',
  '#f15bb5',
]

type Step = 'profile' | 'in-room'

function loadProfile() {
  try {
    const raw = localStorage.getItem('party:profile')
    if (raw) {
      const saved = JSON.parse(raw) as {
        name: string
        avatar: string
        color: string
      }
      // O ninja com tom de pele (🥷 + modificador) bugava na TV.
      saved.avatar = saved.avatar.replace('🥷🏻', '🥷')
      return saved
    }
  } catch {
    /* perfil corrompido: começa do zero */
  }
  return {
    name: '',
    avatar: AVATARS[Math.floor(Math.random() * AVATARS.length)],
    color: COLORS[Math.floor(Math.random() * COLORS.length)],
  }
}

function playerIdFor(code: string): string {
  const key = `party:player-id:${code}`
  let id = sessionStorage.getItem(key)
  if (!id) {
    id = crypto.randomUUID()
    sessionStorage.setItem(key, id)
  }
  return id
}

export default function PlayerPage() {
  const [searchParams] = useSearchParams()
  const codeFromUrl = (searchParams.get('sala') || '').toUpperCase()

  const [code, setCode] = useState(isValidRoomCode(codeFromUrl) ? codeFromUrl : '')
  const [profile, setProfile] = useState(loadProfile)
  const [step, setStep] = useState<Step>('profile')
  const [status, setStatus] = useState<ConnStatus>('connecting')
  const [roomState, setRoomState] = useState<RoomState>('lobby')
  const [players, setPlayers] = useState<Player[]>([])
  const [game, setGame] = useState<HangmanPublicState | TicTacToePublicState | MemoryPublicState | BattleshipPublicState | LudoState | QuemPublicState | UnoPublicState | SenhaPublicState | TabuPublicState | PerfilPublicState | SerpentesState | null>(null)
  const [myId, setMyId] = useState('')
  const [formError, setFormError] = useState('')
  const sessionRef = useRef<PlayerSession | null>(null)
  const joinedAtRef = useRef(0)

  const codeLocked = isValidRoomCode(codeFromUrl)

  useEffect(() => {
    return () => sessionRef.current?.leave()
  }, [])

  const enter = () => {
    const cleanCode = code.trim().toUpperCase()
    const name = profile.name.trim()
    if (!isValidRoomCode(cleanCode)) {
      setFormError('Digite o código de 4 letras que aparece na TV.')
      return
    }
    if (!name) {
      setFormError('Escolha um nome para aparecer na TV.')
      return
    }
    setFormError('')
    localStorage.setItem('party:profile', JSON.stringify({ ...profile, name }))

    if (!joinedAtRef.current) joinedAtRef.current = Date.now()
    const player: Player = {
      id: playerIdFor(cleanCode),
      name,
      avatar: profile.avatar,
      color: profile.color,
      joinedAt: joinedAtRef.current,
    }

    setStep('in-room')
    setStatus('connecting')
    setRoomState('lobby')
    setGame(null)
    setMyId(player.id)
    sessionRef.current?.leave()
    sessionRef.current = joinRoom(cleanCode, player, {
      onStatus: setStatus,
      onRoom: (state, list) => {
        setRoomState(state)
        setPlayers(list)
        if (state === 'lobby') setGame(null)
      },
      onGame: (value) => {
        setGame(
          isHangmanPublicState(value) ||
            isTicTacToePublicState(value) ||
            isMemoryPublicState(value) ||
            isBattleshipPublicState(value) ||
            isLudoState(value) ||
            isQuemPublicState(value) ||
            isUnoPublicState(value) ||
            isSenhaPublicState(value) ||
            isTabuPublicState(value) ||
            isPerfilPublicState(value) ||
            isSerpentesState(value)
            ? value
            : null,
        )
      },
    })
  }

  const leave = () => {
    sessionRef.current?.leave()
    sessionRef.current = null
    joinedAtRef.current = 0
    setStep('profile')
    setPlayers([])
    setGame(null)
  }

  if (step === 'in-room') {
    return (
      <main className="phone">
        <div
          className="phone-card"
          style={{ '--player-color': profile.color } as React.CSSProperties}
        >
          <span className="phone-avatar">{profile.avatar}</span>
          <h1>{profile.name.trim()}</h1>
          <p className="muted">Sala {code.trim().toUpperCase()}</p>

          {status === 'online' && roomState === 'lobby' && (
            <>
              <p className="phone-big">Você está conectado! 🎉</p>
              <p className="waiting">
                Aguardando o host iniciar
                <span className="dots">
                  <span>.</span>
                  <span>.</span>
                  <span>.</span>
                </span>
              </p>
              {players.length > 0 && (
                <p className="muted">
                  {players.length} {players.length === 1 ? 'jogador' : 'jogadores'} na sala
                </p>
              )}
            </>
          )}

          {status === 'online' && roomState === 'started' && game?.game === 'forca' && (
            <HangmanPhone
              game={game}
              players={players}
              myId={myId}
              onAction={(action) => sessionRef.current?.sendAction(action)}
            />
          )}

          {status === 'online' && roomState === 'started' && game?.game === 'velha' && (
            <TicTacToePhone
              game={game}
              players={players}
              myId={myId}
              onAction={(action) => sessionRef.current?.sendAction(action)}
            />
          )}
          {status === 'online' && roomState === 'started' && game?.game === 'memoria' && (
            <MemoryPhone
              game={game}
              players={players}
              myId={myId}
              onAction={(action) => sessionRef.current?.sendAction(action)}
            />
          )}
          {status === 'online' && roomState === 'started' && game?.game === 'batalha' && (
            <BattleshipPhone
              game={game}
              players={players}
              myId={myId}
              onAction={(action) => sessionRef.current?.sendAction(action)}
            />
          )}

          {status === 'online' && roomState === 'started' && game?.game === 'ludo' && (
            <LudoPhone
              game={game}
              players={players}
              myId={myId}
              onAction={(action) => sessionRef.current?.sendAction(action)}
            />
          )}

          {status === 'online' && roomState === 'started' && game?.game === 'quem' && (
            <QuemPhone
              game={game}
              players={players}
              myId={myId}
              onAction={(action) => sessionRef.current?.sendAction(action)}
            />
          )}

          {status === 'online' && roomState === 'started' && game?.game === 'uno' && (
            <UnoPhone
              game={game}
              players={players}
              myId={myId}
              onAction={(action) => sessionRef.current?.sendAction(action)}
            />
          )}

          {status === 'online' && roomState === 'started' && game?.game === 'senha' && (
            <SenhaPhone
              game={game}
              players={players}
              myId={myId}
              onAction={(action) => sessionRef.current?.sendAction(action)}
            />
          )}

          {status === 'online' && roomState === 'started' && game?.game === 'tabu' && (
            <TabuPhone
              game={game}
              players={players}
              myId={myId}
              onAction={(action) => sessionRef.current?.sendAction(action)}
            />
          )}

          {status === 'online' && roomState === 'started' && game?.game === 'perfil' && (
            <PerfilPhone
              game={game}
              players={players}
              myId={myId}
              onAction={(action) => sessionRef.current?.sendAction(action)}
            />
          )}

          {status === 'online' && roomState === 'started' && game?.game === 'serpentes' && (
            <SerpentesPhone
              game={game}
              players={players}
              myId={myId}
              onAction={(action) => sessionRef.current?.sendAction(action)}
            />
          )}

          {status === 'online' && roomState === 'started' && !game && (
            <>
              <p className="phone-big">O jogo começou! 🚀</p>
              <p className="muted">Preparando o jogo…</p>
            </>
          )}

          {status === 'connecting' && <p className="phone-big">Conectando à sala…</p>}

          {status === 'reconnecting' && (
            <>
              <p className="phone-big">Conexão caiu 😬</p>
              <p className="muted">Tentando reconectar automaticamente…</p>
            </>
          )}

          {status === 'not-found' && (
            <>
              <p className="phone-big">Sala não encontrada 🔍</p>
              <p className="muted">
                Confira se o código <strong>{code.trim().toUpperCase()}</strong> é o mesmo da TV e
                se a tela da TV continua aberta. Continuo tentando por aqui.
              </p>
            </>
          )}

          {status === 'error' && (
            <>
              <p className="phone-big">Erro de conexão</p>
              <p className="muted">Verifique sua internet e tente de novo.</p>
            </>
          )}

          <button className="btn btn-ghost" onClick={leave}>
            Sair da sala
          </button>
        </div>
      </main>
    )
  }

  return (
    <main className="phone">
      <form
        className="phone-card"
        onSubmit={(e) => {
          e.preventDefault()
          enter()
        }}
      >
        <h1 className="logo">🎉 Party Game</h1>

        <label className="field">
          <span>Código da sala</span>
          <input
            className="code-input"
            value={code}
            disabled={codeLocked}
            onChange={(e) =>
              setCode(e.target.value.toUpperCase().replace(/[^A-Z]/g, '').slice(0, 4))
            }
            placeholder="ABCD"
            autoCapitalize="characters"
            autoComplete="off"
            inputMode="text"
            maxLength={4}
          />
          {codeLocked && <small className="muted">Código recebido pelo QR Code ✓</small>}
        </label>

        <label className="field">
          <span>Seu nome</span>
          <input
            value={profile.name}
            onChange={(e) => setProfile({ ...profile, name: e.target.value.slice(0, 16) })}
            placeholder="Como vão te chamar na TV?"
            autoComplete="nickname"
            maxLength={16}
          />
        </label>

        <div className="field">
          <span>Avatar</span>
          <div className="picker-row">
            {AVATARS.map((avatar) => (
              <button
                key={avatar}
                type="button"
                className={`picker-btn ${profile.avatar === avatar ? 'selected' : ''}`}
                onClick={() => setProfile({ ...profile, avatar })}
                aria-label={`Avatar ${avatar}`}
              >
                {avatar}
              </button>
            ))}
          </div>
        </div>

        <div className="field">
          <span>Cor</span>
          <div className="picker-row">
            {COLORS.map((color) => (
              <button
                key={color}
                type="button"
                className={`color-btn ${profile.color === color ? 'selected' : ''}`}
                style={{ background: color }}
                onClick={() => setProfile({ ...profile, color })}
                aria-label={`Cor ${color}`}
              />
            ))}
          </div>
        </div>

        <div
          className="preview-chip"
          style={{ '--player-color': profile.color } as React.CSSProperties}
        >
          <span className="player-avatar">{profile.avatar}</span>
          <span className="player-name">{profile.name.trim() || 'Seu nome'}</span>
        </div>

        {formError && <p className="form-error">{formError}</p>}

        <button className="btn btn-start" type="submit">
          Entrar na sala →
        </button>
      </form>
    </main>
  )
}
