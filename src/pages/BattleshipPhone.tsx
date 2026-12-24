import { useState } from 'react'
import BattleshipBoard from '../components/BattleshipBoard'
import Scoreboard from '../components/Scoreboard'
import { shipCells, TOTAL_PARTS, type BattleshipPublicState } from '../game/battleship'
import type { GameAction, Player } from '../lib/types'

interface Props {
  game: BattleshipPublicState
  players: Player[]
  myId: string
  onAction: (action: GameAction) => void
}

export default function BattleshipPhone({ game, players, myId, onAction }: Props) {
  const [tab, setTab] = useState<'attack' | 'map'>('attack')
  const [selectedSize, setSelectedSize] = useState<number | null>(null)
  const [horizontal, setHorizontal] = useState(true)
  const [placementHint, setPlacementHint] = useState('')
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
            : game.phase === 'placing'
              ? '👀 Os duelistas estão posicionando as frotas…'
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

  if (game.phase === 'placing') {
    const placedSizes = game.myPlacedShips.map((ship) => ship.size)
    const nextUnplaced = game.myFleetOrder.find((size) => !placedSizes.includes(size))
    const activeSize = selectedSize ?? nextUnplaced ?? null
    const allPlaced = placedSizes.length === game.myFleetOrder.length
    const iAmReady = game.ready[myId]

    const tryPlace = (cell: number) => {
      if (activeSize === null || iAmReady) return
      const cells = shipCells(activeSize, cell, horizontal)
      const occupied = new Set(
        game.myPlacedShips
          .filter((ship) => ship.size !== activeSize)
          .flatMap((ship) => ship.cells),
      )
      if (!cells || cells.some((c) => occupied.has(c))) {
        setPlacementHint('Não cabe aí — tente outra casa ou gire o navio. 🔄')
        return
      }
      setPlacementHint('')
      onAction({ type: 'place-ship', size: activeSize, cell, horizontal })
      setSelectedSize(null)
    }

    return (
      <div className="hangman-phone">
        <p className="game-category">
          ⚓ Batalha Naval · Partida {game.round} · Posicione sua frota
        </p>
        {iAmReady ? (
          <p className="phone-big">
            ✅ Frota pronta! Aguardando {opponent?.name ?? 'o adversário'}…
          </p>
        ) : (
          <p className="phone-big">
            {allPlaced
              ? 'Todos posicionados! Confira e confirme. ⚓'
              : `Toque numa casa para colocar o navio de tamanho ${activeSize}.`}
          </p>
        )}

        <div className="ship-tray" role="group" aria-label="Seus navios">
          {game.myFleetOrder.map((size) => {
            const placed = placedSizes.includes(size)
            return (
              <button
                key={size}
                type="button"
                className={`ship-chip ${activeSize === size ? 'ship-chip-active' : ''} ${
                  placed ? 'ship-chip-placed' : ''
                }`}
                disabled={iAmReady}
                onClick={() => setSelectedSize(size)}
              >
                <span
                  className={`ship-chip-blocks ${
                    horizontal ? 'ship-chip-blocks-h' : 'ship-chip-blocks-v'
                  }`}
                  aria-hidden="true"
                >
                  {Array.from({ length: size }, (_, i) => (
                    <span key={i} className="ship-chip-block" />
                  ))}
                </span>
                <span>
                  {size}
                  {placed ? ' ✓' : ''}
                </span>
              </button>
            )
          })}
        </div>

        <BattleshipBoard
          shots={{}}
          shipCells={game.myShips}
          disabled={iAmReady}
          onCellClick={tryPlace}
        />

        {placementHint && <p className="muted center">{placementHint}</p>}
        <p className="muted center">
          {opponent?.name ?? 'Adversário'}: {game.placedCount[opponentId ?? ''] ?? 0}/4
          navios posicionados
          {opponentId && game.ready[opponentId] ? ' ✅ pronto' : ''}
        </p>

        {!iAmReady && (
          <>
            <div className="btn-row">
              <button
                type="button"
                className="btn btn-ghost"
                onClick={() => setHorizontal((value) => !value)}
              >
                🔄 Girar ({horizontal ? 'horizontal' : 'vertical'})
              </button>
              {activeSize !== null && placedSizes.includes(activeSize) && (
                <button
                  type="button"
                  className="btn btn-ghost"
                  onClick={() => onAction({ type: 'remove-ship', size: activeSize })}
                >
                  Retirar navio {activeSize}
                </button>
              )}
            </div>
            <div className="btn-row">
              <button
                type="button"
                className="btn btn-ghost"
                onClick={() => onAction({ type: 'random-fleet' })}
              >
                🎲 Aleatório
              </button>
              <button
                type="button"
                className="btn btn-ghost"
                disabled={placedSizes.length === 0}
                onClick={() => onAction({ type: 'clear-fleet' })}
              >
                Limpar
              </button>
              <button
                type="button"
                className="btn btn-start btn-confirm-fleet"
                disabled={!allPlaced}
                onClick={() => onAction({ type: 'confirm-fleet' })}
              >
                ✅ Pronto!
              </button>
            </div>
          </>
        )}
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
            sunkCells={game.sunkCells[opponentId]}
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
            sunkCells={game.sunkCells[myId]}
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
