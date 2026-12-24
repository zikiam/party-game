import { useState } from 'react'
import BattleshipBoard from '../components/BattleshipBoard'
import Scoreboard from '../components/Scoreboard'
import { TOTAL_PARTS, type BattleshipPublicState } from '../game/battleship'
import type { GameAction, Player } from '../lib/types'

interface Props {
  game: BattleshipPublicState
  players: Player[]
  myId: string
  onAction: (action: GameAction) => void
}

export default function BattleshipPhone({ game, players, myId, onAction }: Props) {
  const [tab, setTab] = useState<'attack' | 'map'>('attack')
  const isDuelist = game.duelists.includes(myId)
  const opponentId = game.duelists.find((id) => id !== myId)
  const opponent = players.find((p) => p.id === opponentId)
  const currentPlayer = players.find((p) => p.id === game.currentPlayerId)
  const winner = players.find((p) => p.id === game.winnerId)
  const isMyTurn = game.phase === 'playing' && game.currentPlayerId === myId
  const over = game.phase === 'round-over'

  if (!isDuelist) {
    return (
      <div className="hangman-phone">
        <p className="game-category">⚓ Batalha Naval · Partida {game.round}</p>
        <p className="phone-big">
          {over
            ? `${winner?.name ?? 'Alguém'} venceu! 🏆`
            : `👀 Você está assistindo — vez de ${currentPlayer?.avatar ?? ''} ${
                currentPlayer?.name ?? '…'
              }`}
        </p>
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

  return (
    <div className="hangman-phone">
      <p className="game-category">
        ⚓ Batalha Naval · Partida {game.round} · Você: {game.remainingParts[myId]}/
        {TOTAL_PARTS} partes · {opponent?.name ?? 'Adversário'}:{' '}
        {opponentId ? game.remainingParts[opponentId] : TOTAL_PARTS}/{TOTAL_PARTS}
      </p>

      {over ? (
        <p className="phone-big">
          {winner?.id === myId ? 'Você venceu a batalha! 🏆' : `${winner?.name} venceu! 🏆`}
        </p>
      ) : isMyTurn ? (
        <p className="phone-big">Sua vez! Escolha onde atirar 🎯</p>
      ) : (
        <p className="phone-big">
          Vez de {currentPlayer?.avatar} {currentPlayer?.name ?? '…'}
        </p>
      )}

      <div className="bs-tabs" role="tablist" aria-label="Tabuleiros">
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'attack'}
          className={`bs-tab ${tab === 'attack' ? 'bs-tab-active' : ''}`}
          onClick={() => setTab('attack')}
        >
          🎯 Atacar
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'map'}
          className={`bs-tab ${tab === 'map' ? 'bs-tab-active' : ''}`}
          onClick={() => setTab('map')}
        >
          🗺️ Ver Meu Mapa
        </button>
      </div>

      {tab === 'attack' && opponentId ? (
        <>
          <p className="muted center">
            Tabuleiro de {opponent?.avatar} {opponent?.name} (navios escondidos)
          </p>
          <BattleshipBoard
            shots={game.shots[opponentId]}
            shipCells={over ? (game.revealedShips?.[opponentId] ?? []) : []}
            lastShotCell={
              game.lastShot?.playerId === myId ? game.lastShot.cell : null
            }
            disabled={!isMyTurn}
            onCellClick={(cell) => onAction({ type: 'fire-shot', cell })}
          />
        </>
      ) : (
        <>
          <p className="muted center">Seus navios 🚢 e os tiros do adversário</p>
          <BattleshipBoard
            shots={game.shots[myId]}
            shipCells={game.myShips}
            lastShotCell={
              game.lastShot && game.lastShot.playerId !== myId
                ? game.lastShot.cell
                : null
            }
          />
        </>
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
