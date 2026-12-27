import type { SerpentesState } from '../game/serpentes'
import type { GameAction, Player } from '../lib/types'

interface Props {
  game: SerpentesState
  players: Player[]
  myId: string
  onAction: (action: GameAction) => void
}

export default function SerpentesPhone({ game, players, myId, onAction }: Props) {
  const playing = game.playerIds.includes(myId)
  const myTurn = game.currentPlayerId === myId && game.phase === 'playing'
  const current = players.find((p) => p.id === game.currentPlayerId)
  const myPosition = game.positions[myId]

  return (
    <div className="senha-phone">
      <p className="phone-big">🐍 Escadas e Serpentes</p>
      {playing ? (
        <p className="muted center">
          Você está na casa <strong>{myPosition}</strong> de 100
          {game.lastDice ? ` · último dado: ${game.lastDice}` : ''}
        </p>
      ) : (
        <p className="muted center">👀 Você está assistindo esta partida.</p>
      )}

      {game.phase === 'round-over' ? (
        <p className="phone-big">
          🏆 {players.find((p) => p.id === game.winnerId)?.name} venceu!
        </p>
      ) : myTurn ? (
        <button
          type="button"
          className="btn btn-start btn-big perfil-chutar"
          onClick={() => onAction({ type: 'roll-dice' })}
        >
          🎲 Rolar Dado
        </button>
      ) : (
        <p className="phone-big">
          Vez de {current?.avatar} {current?.name}
        </p>
      )}

      {playing && game.lastMoveByPlayer[myId] && (
        <p className="muted center">
          Sua última jogada: {game.lastMoveByPlayer[myId]}
        </p>
      )}
      <p className="muted center">{game.lastMessage}</p>
    </div>
  )
}
