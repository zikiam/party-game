import Scoreboard from '../components/Scoreboard'
import type { MemoryPublicState } from '../game/memory'
import type { GameAction, Player } from '../lib/types'

interface Props {
  game: MemoryPublicState
  players: Player[]
  myId: string
  onAction: (action: GameAction) => void
}

export default function MemoryPhone({ game, players, myId, onAction }: Props) {
  const isMyTurn = game.phase === 'playing' && game.currentPlayerId === myId
  const currentPlayer = players.find((p) => p.id === game.currentPlayerId)
  const winner = players.find((p) => p.id === game.winnerId)
  const pairsFound = game.cards.filter((c) => c.matchedBy).length / 2

  return (
    <div className="hangman-phone">
      <p className="game-category">
        🃏 Jogo da Memória · Partida {game.round} · {pairsFound}/{game.cards.length / 2} pares
      </p>

      {game.phase === 'round-over' ? (
        <>
          <p className="phone-big">
            {winner
              ? winner.id === myId
                ? 'Você venceu! 🏆'
                : `${winner.name} venceu! 🏆`
              : 'Empate! 🤝'}
          </p>
          <p className="muted center">Aguardando a TV iniciar a próxima partida…</p>
        </>
      ) : isMyTurn ? (
        <p className="phone-big">
          {game.flipped.length === 0
            ? 'Sua vez! Escolha uma carta. 🎯'
            : game.flipped.length === 1
              ? 'Agora escolha a segunda carta.'
              : 'Não é par…'}
        </p>
      ) : (
        <p className="phone-big">
          Vez de {currentPlayer?.avatar} {currentPlayer?.name ?? '…'}
        </p>
      )}

      <div className="memory-phone-grid" role="group" aria-label="Cartas numeradas">
        {game.cards.map((card, index) => {
          const matched = card.matchedBy !== null
          const mine = card.matchedBy === myId
          return (
            <button
              key={index}
              type="button"
              className={`memory-phone-card ${card.faceUp ? 'memory-card-up' : ''} ${
                matched ? (mine ? 'memory-card-mine' : 'memory-card-taken') : ''
              }`}
              disabled={!isMyTurn || matched || card.faceUp || game.flipped.length >= 2}
              onClick={() => onAction({ type: 'flip-card', card: index })}
              aria-label={`Carta ${index + 1}${matched ? ' (já encontrada)' : ''}`}
            >
              <span className="memory-card-number">{index + 1}</span>
              <span className="memory-card-emoji">{card.emoji ?? '?'}</span>
            </button>
          )
        })}
      </div>

      <p className="muted center">{game.lastMessage}</p>

      <Scoreboard
        players={players}
        scores={game.scores}
        currentPlayerId={game.phase === 'playing' ? game.currentPlayerId : null}
        winnerId={game.winnerId}
        compact
      />
      <p className="muted center">Placar em pares encontrados.</p>
    </div>
  )
}
