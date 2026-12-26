import { useState } from 'react'
import Countdown from '../components/Countdown'
import type { PerfilPublicState } from '../game/perfil'
import type { GameAction, Player } from '../lib/types'

interface Props {
  game: PerfilPublicState
  players: Player[]
  myId: string
  onAction: (action: GameAction) => void
}

export default function PerfilPhone({ game, players, myId, onAction }: Props) {
  const [open, setOpen] = useState(false)
  const [text, setText] = useState('')
  const blocked = game.blockedIds.includes(myId)
  const playing = game.playerIds.includes(myId)
  const over = game.phase === 'round-over' || game.phase === 'finished'
  const winner = players.find((p) => p.id === game.roundWinnerId)

  const submit = () => {
    if (!text.trim()) return
    onAction({ type: 'perfil-guess', text: text.trim() })
    setText('')
    setOpen(false)
  }

  return (
    <div className="senha-phone">
      <p className="phone-big">🃏 Perfil / Dicas em Cascata</p>
      <p className="muted center">
        Rodada {game.round}/{game.totalRounds} · {game.categoryEmoji}{' '}
        {game.category} · {game.hintsRevealed}/5 dicas · vale{' '}
        {game.pointsNow} ponto(s)
        {game.phase === 'playing' && (
          <>
            {' · '}
            <Countdown endsAt={game.endsAt} />
          </>
        )}
      </p>

      {over ? (
        <p className="phone-big">
          {game.answer ? `Era: ${game.answer}! ` : ''}
          {winner
            ? `${winner.avatar} ${winner.name} levou +${game.roundPoints}.`
            : 'Ninguém pontuou.'}
        </p>
      ) : !playing ? (
        <p className="muted center">👀 Você está assistindo esta partida.</p>
      ) : blocked ? (
        <p className="phone-big">🚫 Bloqueado nesta rodada</p>
      ) : game.phase === 'validating' ? (
        <p className="muted center">
          🤔 Aguardando o host validar o chute
          {game.pendingGuess
            ? ` de ${players.find((p) => p.id === game.pendingGuess?.playerId)?.name ?? ''}: "${game.pendingGuess.text}"`
            : ''}
          …
        </p>
      ) : !open ? (
        <button
          type="button"
          className="btn btn-start btn-big perfil-chutar"
          onClick={() => setOpen(true)}
        >
          🎯 CHUTAR! (vale {game.pointsNow})
        </button>
      ) : (
        <div className="perfil-guess-box">
          <input
            className="perfil-input"
            value={text}
            onChange={(event) => setText(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter') submit()
            }}
            placeholder="Qual é o seu palpite?"
            autoFocus
            maxLength={60}
          />
          <div className="btn-row">
            <button
              type="button"
              className="btn btn-start btn-big"
              disabled={!text.trim()}
              onClick={submit}
            >
              Confirmar Chute
            </button>
            <button
              type="button"
              className="btn btn-ghost btn-big"
              onClick={() => setOpen(false)}
            >
              Cancelar
            </button>
          </div>
          <p className="muted center">
            ⚠️ Se o host rejeitar, você fica bloqueado nesta rodada.
          </p>
        </div>
      )}
      <p className="muted center">{game.lastMessage}</p>
    </div>
  )
}
