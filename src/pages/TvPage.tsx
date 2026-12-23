import { useCallback, useEffect, useRef, useState } from 'react'
import { QRCodeSVG } from 'qrcode.react'
import HangmanFigure from '../components/HangmanFigure'
import Scoreboard from '../components/Scoreboard'
import {
  applyGuess,
  createRound,
  nextPlayerId,
  toPublicState,
  type HangmanState,
} from '../game/hangman'
import { createHost, transportName } from '../lib/transport'
import {
  RoomCodeTakenError,
  generateRoomCode,
  joinUrl,
  type ConnStatus,
  type GameAction,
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
  const [game, setGame] = useState<HangmanState | null>(null)
  const sessionRef = useRef<HostSession | null>(null)
  const retriesRef = useRef(0)
  // Espelhos em ref para os callbacks do transporte nunca lerem estado velho.
  const playersRef = useRef<Player[]>([])
  const gameRef = useRef<HangmanState | null>(null)

  const updateGame = useCallback((next: HangmanState | null) => {
    gameRef.current = next
    setGame(next)
    sessionRef.current?.broadcastGame(next ? toPublicState(next) : null)
  }, [])

  const handleAction = useCallback(
    (playerId: string, action: GameAction) => {
      const current = gameRef.current
      if (!current) return
      const next = applyGuess(current, playerId, action, playersRef.current)
      if (next) updateGame(next)
    },
    [updateGame],
  )

  useEffect(() => {
    let cancelled = false
    setPlayers([])
    playersRef.current = []
    setRoomState('lobby')
    setStatus('connecting')
    gameRef.current = null
    setGame(null)

    createHost(code, {
      onPlayers: (list) => {
        if (cancelled) return
        playersRef.current = list
        setPlayers(list)
        // Se quem estava na vez saiu no meio da rodada, passa a vez.
        const current = gameRef.current
        if (
          current &&
          current.phase === 'playing' &&
          current.currentPlayerId &&
          !list.some((p) => p.id === current.currentPlayerId) &&
          list.length > 0
        ) {
          const nextId = nextPlayerId(list, null)
          const nextPlayer = list.find((p) => p.id === nextId)
          updateGame({
            ...current,
            currentPlayerId: nextId,
            lastMessage: `Um jogador saiu. Vez de ${nextPlayer?.name ?? ''}.`,
          })
        }
      },
      onStatus: (s) => {
        if (!cancelled) setStatus(s)
      },
      onAction: handleAction,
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
  }, [code, handleAction])

  const changeRoomState = (state: RoomState) => {
    setRoomState(state)
    sessionRef.current?.setRoomState(state)
  }

  const startGame = () => {
    changeRoomState('started')
    updateGame(
      createRound({
        round: 1,
        players: playersRef.current,
        scores: {},
        currentPlayerId: playersRef.current[0]?.id ?? null,
        previousWord: null,
      }),
    )
  }

  const nextRound = () => {
    const current = gameRef.current
    if (!current) return
    updateGame(
      createRound({
        round: current.round + 1,
        players: playersRef.current,
        scores: current.scores,
        // A próxima rodada começa com o jogador seguinte ao da vez atual.
        currentPlayerId: nextPlayerId(playersRef.current, current.currentPlayerId),
        previousWord: current.word,
      }),
    )
  }

  const backToLobby = () => {
    updateGame(null)
    changeRoomState('lobby')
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
              onClick={startGame}
            >
              ▶ Iniciar Jogo
            </button>
            {players.length === 0 && (
              <p className="muted center">O botão libera quando o primeiro jogador entrar.</p>
            )}
          </div>
        </section>
      ) : (
        <section className="tv-game">
          {game ? (
            <>
              <div className="tv-game-main">
                <div className="tv-game-figure">
                  <HangmanFigure errors={game.errors} />
                  <p className="errors-label">
                    Erros: {game.errors}/6
                  </p>
                </div>

                <div className="tv-game-center">
                  <p className="game-category">
                    Rodada {game.round} · Dica: <strong>{game.category}</strong>
                  </p>
                  <div className="word-slots" aria-label="Palavra secreta">
                    {toPublicState(game).maskedWord.map((letter, i) => (
                      <span
                        key={i}
                        className={`word-slot ${letter ? 'word-slot-filled' : ''} ${
                          game.phase === 'round-over' && !game.usedLetters.includes(game.word[i])
                            ? 'word-slot-revealed'
                            : ''
                        }`}
                      >
                        {letter ?? ''}
                      </span>
                    ))}
                  </div>

                  <p className="game-message">{game.lastMessage}</p>

                  <div className="wrong-letters">
                    <span className="muted">Letras erradas:</span>
                    {game.wrongLetters.length === 0 ? (
                      <span className="muted"> nenhuma ainda</span>
                    ) : (
                      game.wrongLetters.map((letter) => (
                        <span key={letter} className="wrong-letter">
                          {letter}
                        </span>
                      ))
                    )}
                  </div>

                  {game.phase === 'playing' ? (
                    <p className="turn-banner">
                      {(() => {
                        const current = players.find((p) => p.id === game.currentPlayerId)
                        return current
                          ? `${current.avatar} Vez de ${current.name}`
                          : 'Aguardando jogadores…'
                      })()}
                    </p>
                  ) : (
                    <div className="btn-row">
                      <button className="btn btn-start" onClick={nextRound}>
                        Próxima rodada →
                      </button>
                    </div>
                  )}
                </div>

                <Scoreboard
                  players={players}
                  scores={game.scores}
                  currentPlayerId={game.phase === 'playing' ? game.currentPlayerId : null}
                  winnerId={game.winnerId}
                />
              </div>

              <div className="btn-row">
                <button className="btn btn-ghost" onClick={backToLobby}>
                  ← Voltar ao lobby
                </button>
                <button className="btn btn-ghost" onClick={newRoom}>
                  Nova sala
                </button>
              </div>
            </>
          ) : (
            <p className="muted center">Preparando o jogo…</p>
          )}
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
