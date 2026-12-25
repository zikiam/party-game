import Countdown from '../components/Countdown'
import type { TabuPublicState } from '../game/tabu'
import type { GameAction, Player } from '../lib/types'

interface Props {
  game: TabuPublicState
  players: Player[]
  myId: string
  onAction: (action: GameAction) => void
}

export default function TabuPhone({ game, players, myId, onAction }: Props) {
  const nameOf = (id: string) => players.find((p) => p.id === id)
  const myTeam = game.teams.A.includes(myId)
    ? 'A'
    : game.teams.B.includes(myId)
      ? 'B'
      : null
  const isMestre = myId === game.mestreId
  const isGuesser = myId === game.guesserId
  const isFiscal = myTeam !== null && myTeam !== game.activeTeam
  const over = game.phase === 'round-over'

  const cardView = game.card && (
    <div className="tabu-card">
      <span className="tabu-card-word">{game.card.word}</span>
      <span className="tabu-card-label">🚫 Não pode falar:</span>
      <ul className="tabu-forbidden">
        {game.card.forbidden.map((word) => (
          <li key={word}>{word}</li>
        ))}
      </ul>
    </div>
  )

  return (
    <div className="senha-phone">
      <p className="phone-big">
        🚫 O Mestre / Tabu {myTeam ? `· Equipe ${myTeam}` : '· Espectador'}
      </p>
      <p className="muted center">
        Equipe A {game.teamScores.A} × {game.teamScores.B} Equipe B · meta 15
        {!over && (
          <>
            {' · '}
            <Countdown endsAt={game.endsAt} />
          </>
        )}
      </p>

      {over ? (
        <p className="phone-big">
          🏆 A Equipe {game.winnerTeam} venceu! Veja o pódio na TV.
        </p>
      ) : isMestre ? (
        <>
          <p className="muted center">
            🎤 Você é o Mestre! Faça {nameOf(game.guesserId)?.avatar}{' '}
            {nameOf(game.guesserId)?.name} acertar sem falar as proibidas.
          </p>
          {cardView}
          <div className="btn-row">
            <button
              type="button"
              className="btn btn-start btn-big"
              onClick={() => onAction({ type: 'tabu-correct' })}
            >
              ✅ Acertou (+1)
            </button>
            <button
              type="button"
              className="btn btn-ghost btn-big"
              disabled={game.skipsLeft <= 0}
              onClick={() => onAction({ type: 'tabu-skip' })}
            >
              ⏭️ Pular ({game.skipsLeft})
            </button>
            <button
              type="button"
              className="btn btn-ghost btn-big"
              onClick={() => onAction({ type: 'tabu-end' })}
            >
              Passar vez
            </button>
          </div>
        </>
      ) : isFiscal ? (
        <>
          <p className="muted center">
            👀 Você é Fiscal! Se {nameOf(game.mestreId)?.avatar}{' '}
            {nameOf(game.mestreId)?.name} falar uma proibida, buzina nele!
          </p>
          {cardView}
          <button
            type="button"
            className="btn tabu-buzz"
            onClick={() => onAction({ type: 'tabu-buzz' })}
          >
            🚨 TABU! (Falou palavra proibida)
          </button>
        </>
      ) : isGuesser ? (
        <p className="phone-big">
          🎯 Ouça as dicas do Mestre e tente acertar!
        </p>
      ) : (
        <p className="muted center">
          👀 Assistindo — agora joga a Equipe {game.activeTeam}, com{' '}
          {nameOf(game.mestreId)?.avatar} {nameOf(game.mestreId)?.name} de
          Mestre.
        </p>
      )}
      <p className="muted center">{game.lastMessage}</p>
    </div>
  )
}
