import Scoreboard from '../components/Scoreboard'
import type { QuemPublicState } from '../game/quem'
import type { GameAction, Player } from '../lib/types'

interface Props {
  game: QuemPublicState
  players: Player[]
  myId: string
  onAction: (action: GameAction) => void
}

export default function QuemPhone({ game, players, myId, onAction }: Props) {
  const isPlayer = game.playerIds.includes(myId)
  const currentPlayer = players.find((p) => p.id === game.currentPlayerId)
  const guesser = players.find((p) => p.id === game.guesserId)
  const over = game.phase === 'round-over'
  const isMyTurn = game.phase === 'playing' && game.currentPlayerId === myId
  const iGuessed = game.guessedIds.includes(myId)
  const myVote = game.votes[myId]
  const myGuessVote = game.guessVotes[myId]

  return (
    <div className="hangman-phone">
      <p className="game-category">
        🤔 Quem sou eu? · Rodada {game.round} · {game.categoryEmoji}{' '}
        {game.category}
      </p>

      {over ? (
        <p className="phone-big">Revelação final na TV! 🎉</p>
      ) : game.phase === 'guessing' ? (
        <p className="phone-big">
          {game.guesserId === myId
            ? '🎯 Diga seu chute em voz alta!'
            : `🎯 ${guesser?.avatar ?? ''} ${guesser?.name ?? ''} chutou! Acertou?`}
        </p>
      ) : isMyTurn ? (
        <p className="phone-big">Faça uma pergunta de SIM ou NÃO! 🗣️</p>
      ) : (
        <p className="phone-big">
          Vez de {currentPlayer?.avatar} {currentPlayer?.name ?? '…'} perguntar
        </p>
      )}

      <ul className="quem-list" aria-label="Palavras dos jogadores">
        {game.entries.map((entry) => {
          const player = players.find((p) => p.id === entry.id)
          const isMe = entry.id === myId
          const isTurn =
            game.phase !== 'round-over' && game.currentPlayerId === entry.id
          return (
            <li
              key={entry.id}
              className={`quem-entry ${isTurn ? 'quem-entry-turn' : ''} ${
                entry.guessed ? 'quem-entry-guessed' : ''
              }`}
              style={
                player
                  ? ({ '--player-color': player.color } as React.CSSProperties)
                  : undefined
              }
            >
              <span>
                {player?.avatar} {player?.name ?? '—'}
                {isMe ? ' (você)' : ''}
                {isTurn ? ' 🎤' : ''}
              </span>
              <strong>
                {entry.word ??
                  (isMe ? '??? (Sua palavra secreta)' : '???')}
                {entry.guessed ? ' ✅' : ''}
              </strong>
            </li>
          )
        })}
      </ul>

      {isMyTurn && (
        <div className="btn-row">
          <button
            type="button"
            className="btn btn-ghost"
            onClick={() => onAction({ type: 'pass-turn' })}
          >
            Passar a vez
          </button>
          <button
            type="button"
            className="btn btn-start"
            onClick={() => onAction({ type: 'start-guess' })}
          >
            🎯 Quero chutar minha palavra!
          </button>
        </div>
      )}

      {isPlayer && game.phase === 'playing' && !isMyTurn && (
        <>
          <p className="muted center">Responda à pergunta:</p>
          <div className="btn-row quem-vote-row">
            <button
              type="button"
              className={`btn quem-vote quem-vote-sim ${myVote === 'sim' ? 'quem-vote-active' : ''}`}
              onClick={() => onAction({ type: 'vote-answer', vote: 'sim' })}
            >
              SIM
            </button>
            <button
              type="button"
              className={`btn quem-vote quem-vote-nao ${myVote === 'nao' ? 'quem-vote-active' : ''}`}
              onClick={() => onAction({ type: 'vote-answer', vote: 'nao' })}
            >
              NÃO
            </button>
            <button
              type="button"
              className={`btn quem-vote quem-vote-talvez ${myVote === 'talvez' ? 'quem-vote-active' : ''}`}
              onClick={() => onAction({ type: 'vote-answer', vote: 'talvez' })}
            >
              TALVEZ
            </button>
          </div>
        </>
      )}

      {isPlayer && game.phase === 'guessing' && game.guesserId !== myId && (
        <div className="btn-row quem-vote-row">
          <button
            type="button"
            className={`btn quem-vote quem-vote-sim ${myGuessVote === true ? 'quem-vote-active' : ''}`}
            onClick={() => onAction({ type: 'vote-guess', correct: true })}
          >
            ✅ Acertou
          </button>
          <button
            type="button"
            className={`btn quem-vote quem-vote-nao ${myGuessVote === false ? 'quem-vote-active' : ''}`}
            onClick={() => onAction({ type: 'vote-guess', correct: false })}
          >
            ❌ Errou
          </button>
        </div>
      )}

      {iGuessed && !over && (
        <p className="muted center">
          ✅ Você já descobriu quem é! Continue votando para ajudar a mesa.
        </p>
      )}
      {!isPlayer && !over && (
        <p className="muted center">👀 Você entrou no meio da rodada e está assistindo.</p>
      )}
      <p className="muted center">{game.lastMessage}</p>

      <Scoreboard
        players={players}
        scores={game.scores}
        currentPlayerId={over ? null : game.currentPlayerId}
        winnerId={game.winnerId}
        compact
      />
    </div>
  )
}
