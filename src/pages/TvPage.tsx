import { useEffect, useRef, useState } from 'react'
import { QRCodeSVG } from 'qrcode.react'
import { createHost, transportName } from '../lib/transport'
import {
  RoomCodeTakenError,
  generateRoomCode,
  joinUrl,
  type ConnStatus,
  type HostSession,
  type Player,
  type RoomState,
} from '../lib/types'

const CODE_KEY = 'party:host-code'

function initialCode(): string {
  const saved = sessionStorage.getItem(CODE_KEY)
  if (saved && /^[A-Z]{4}$/.test(saved)) return saved
  const code = generateRoomCode()
  sessionStorage.setItem(CODE_KEY, code)
  return code
}

const STATUS_LABEL: Record<ConnStatus, string> = {
  connecting: 'Criando a sala…',
  online: 'Sala aberta',
  reconnecting: 'Reconectando…',
  'not-found': 'Sala não encontrada',
  error: 'Erro de conexão',
}

export default function TvPage() {
  const [code, setCode] = useState(initialCode)
  const [players, setPlayers] = useState<Player[]>([])
  const [status, setStatus] = useState<ConnStatus>('connecting')
  const [roomState, setRoomState] = useState<RoomState>('lobby')
  const [copied, setCopied] = useState(false)
  const sessionRef = useRef<HostSession | null>(null)
  const retriesRef = useRef(0)

  useEffect(() => {
    let cancelled = false
    setPlayers([])
    setRoomState('lobby')
    setStatus('connecting')

    createHost(code, {
      onPlayers: (list) => {
        if (!cancelled) setPlayers(list)
      },
      onStatus: (s) => {
        if (!cancelled) setStatus(s)
      },
    })
      .then((session) => {
        if (cancelled) {
          session.close()
          return
        }
        retriesRef.current = 0
        sessionRef.current = session
      })
      .catch((err) => {
        if (cancelled) return
        // Código já em uso por outra sala: sorteia outro e tenta de novo.
        if (err instanceof RoomCodeTakenError && retriesRef.current < 8) {
          retriesRef.current += 1
          const next = generateRoomCode()
          sessionStorage.setItem(CODE_KEY, next)
          setCode(next)
        } else {
          setStatus('error')
        }
      })

    return () => {
      cancelled = true
      sessionRef.current?.close()
      sessionRef.current = null
    }
  }, [code])

  const changeRoomState = (state: RoomState) => {
    setRoomState(state)
    sessionRef.current?.setRoomState(state)
  }

  const newRoom = () => {
    const next = generateRoomCode()
    sessionStorage.setItem(CODE_KEY, next)
    setCode(next)
  }

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(joinUrl(code))
      setCopied(true)
      window.setTimeout(() => setCopied(false), 2000)
    } catch {
      /* clipboard indisponível: o código na tela resolve */
    }
  }

  return (
    <main className="tv">
      <header className="tv-header">
        <h1 className="logo">🎉 Party Game</h1>
        <div className={`status-pill status-${status}`}>
          <span className="status-dot" />
          {STATUS_LABEL[status]}
        </div>
      </header>

      {roomState === 'lobby' ? (
        <section className="tv-lobby">
          <div className="tv-join-card">
            <p className="tv-join-hint">Escaneie com o celular para entrar</p>
            <div className="qr-box">
              <QRCodeSVG value={joinUrl(code)} size={280} marginSize={2} />
            </div>
            <p className="tv-code-label">ou digite o código da sala</p>
            <p className="tv-code" aria-label={`Código da sala: ${code.split('').join(' ')}`}>
              {code.split('').map((letter, i) => (
                <span key={i} className="tv-code-letter">
                  {letter}
                </span>
              ))}
            </p>
            <button className="btn btn-ghost" onClick={copyLink}>
              {copied ? '✓ Link copiado!' : 'Copiar link de entrada'}
            </button>
          </div>

          <div className="tv-players">
            <h2>
              Jogadores{' '}
              <span className="player-count">{players.length}</span>
            </h2>
            {players.length === 0 ? (
              <div className="empty-players">
                <p className="empty-emoji">📱</p>
                <p>Aguardando jogadores…</p>
                <p className="muted">Quem escanear o QR Code aparece aqui na hora.</p>
              </div>
            ) : (
              <ul className="player-grid">
                {players.map((player) => (
                  <li
                    key={player.id}
                    className="player-chip"
                    style={{ '--player-color': player.color } as React.CSSProperties}
                  >
                    <span className="player-avatar">{player.avatar}</span>
                    <span className="player-name">{player.name}</span>
                  </li>
                ))}
              </ul>
            )}

            <button
              className="btn btn-start"
              disabled={players.length === 0 || status !== 'online'}
              onClick={() => changeRoomState('started')}
            >
              ▶ Iniciar Jogo
            </button>
            {players.length === 0 && (
              <p className="muted center">O botão libera quando o primeiro jogador entrar.</p>
            )}
          </div>
        </section>
      ) : (
        <section className="tv-started">
          <p className="started-emoji">🚀</p>
          <h2>O jogo começou!</h2>
          <p className="muted">
            {players.length} {players.length === 1 ? 'jogador conectado' : 'jogadores conectados'} —
            a próxima etapa é construir o jogo em si.
          </p>
          <ul className="player-grid center-grid">
            {players.map((player) => (
              <li
                key={player.id}
                className="player-chip"
                style={{ '--player-color': player.color } as React.CSSProperties}
              >
                <span className="player-avatar">{player.avatar}</span>
                <span className="player-name">{player.name}</span>
              </li>
            ))}
          </ul>
          <div className="btn-row">
            <button className="btn btn-ghost" onClick={() => changeRoomState('lobby')}>
              ← Voltar ao lobby
            </button>
            <button className="btn btn-ghost" onClick={newRoom}>
              Nova sala
            </button>
          </div>
        </section>
      )}

      <footer className="tv-footer">
        Sala <strong>{code}</strong> · Tempo real: {transportName}
        {roomState === 'lobby' && (
          <>
            {' · '}
            <button className="link-btn" onClick={newRoom}>
              gerar nova sala
            </button>
          </>
        )}
      </footer>
    </main>
  )
}
