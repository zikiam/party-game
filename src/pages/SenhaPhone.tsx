import Countdown from '../components/Countdown'
import type { SenhaPublicState } from '../game/senha'
import type { GameAction, Player } from '../lib/types'

interface Props {
  game: SenhaPublicState
  players: Player[]
  myId: string
  onAction: (action: GameAction) => void
}

export default function SenhaPhone({ game, players, myId, onAction }: Props) {
  const nameOf = (id: string) => players.find((p) => p.id === id)
  const myTeam = game.teams.A.includes(myId)
    ? 'A'
    : game.teams.B.includes(myId)
      ? 'B'
      : null
  const isDica = myId === game.dicaId
  const isGuesser = myId === game.guesserId
  const over = game.phase === 'round-over'

  return (
    <div className="senha-phone">
      <p className="phone-big">
        🔐 Mega Senha {myTeam ? `· Você é da Dupla ${myTeam}` : '· Espectador'}
      </p>
      <p className="muted center">
        Dupla A {game.teamScores.A} × {game.teamScores.B} Dupla B · meta 10
        {!over && (
          <>
            {' · '}
            <Countdown endsAt={game.endsAt} />
          </>
        )}
      </p>

      <p className="muted center">
        🏅 Ranking individual:{' '}
        {[...game.playerIds]
          .sort(
            (a, b) =>
              (game.individualScores[b] ?? 0) -
              (game.individualScores[a] ?? 0),
          )
          .map(
            (id, index) =>
              `${index + 1}º ${nameOf(id)?.avatar ?? ''} ${nameOf(id)?.name ?? '—'} ${game.individualScores[id] ?? 0}`,
          )
          .join(' · ')}
      </p>

      {over ? (
        <p className="phone-big">
          🏆 A Dupla {game.winnerTeam} venceu! Veja o pódio na TV.
        </p>
      ) : isDica ? (
        <>
          <p className="muted center">
            🎤 Você é o Dica! Categoria: {game.categoryEmoji} {game.category}
          </p>
          <div className="senha-secret">{game.word ?? '…'}</div>
          <p className="muted center">
            Dê dicas por voz para {nameOf(game.guesserId)?.avatar}{' '}
            {nameOf(game.guesserId)?.name} adivinhar — sem falar a senha!
          </p>
          <div className="btn-row">
            <button
              type="button"
              className="btn btn-start btn-big"
              onClick={() => onAction({ type: 'senha-correct' })}
            >
              ✅ Acertou!
            </button>
            <button
              type="button"
              className="btn btn-ghost btn-big"
              disabled={game.skipsLeft <= 0}
              onClick={() => onAction({ type: 'senha-skip' })}
            >
              ⏭️ Pular / Trocar ({game.skipsLeft})
            </button>
          </div>
        </>
      ) : isGuesser ? (
        <>
          <p className="phone-big">🎯 Sua vez de adivinhar!</p>
          <p className="muted center">
            Categoria: {game.categoryEmoji} {game.category}. Olhe para a TV e
            ouça as dicas de {nameOf(game.dicaId)?.avatar}{' '}
            {nameOf(game.dicaId)?.name} por voz.
          </p>
        </>
      ) : (
        <p className="muted center">
          👀 Aguardando a vez da {myTeam ? 'outra dupla' : 'Dupla ' + game.activeTeam}
          … Agora joga a Dupla {game.activeTeam} ({game.categoryEmoji}{' '}
          {game.category}).
        </p>
      )}
      <p className="muted center">{game.lastMessage}</p>
    </div>
  )
}
