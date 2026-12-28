import Dice from '../components/Dice'
import Scoreboard from '../components/Scoreboard'
import {
  HOME_PROGRESS,
  LUDO_COLORS,
  validMoves,
  type LudoState,
} from '../game/ludo'
import type { GameAction, Player } from '../lib/types'

interface Props {
  game: LudoState
  players: Player[]
  myId: string
  onAction: (action: GameAction) => void
}

function pawnStatus(progress: number): string {
  if (progress === -1) return 'na base'
  if (progress >= HOME_PROGRESS) return 'chegou 🏁'
  if (progress >= 51) {
    const remaining = HOME_PROGRESS - progress
    return `na reta final · faltam ${remaining} exato${remaining > 1 ? 's' : ''}`
  }
  return `na casa ${progress + 1} da trilha`
}

export default function LudoPhone({ game, players, myId, onAction }: Props) {
  const myColorIndex = game.playerIds.indexOf(myId)
  const isPlayer = myColorIndex >= 0
  const currentPlayer = players.find((p) => p.id === game.currentPlayerId)
  const currentColor =
    LUDO_COLORS[game.playerIds.indexOf(game.currentPlayerId)]
  const winner = players.find((p) => p.id === game.winnerId)
  const over = game.phase === 'round-over'
  const isMyTurn = !over && game.currentPlayerId === myId
  const moves = validMoves(game, myId)

  return (
    <div className="hangman-phone">
      <p className="game-category">
        🎲 Ludo · Partida {game.round}
        {isPlayer && (
          <>
            {' · Você é '}
            <span
              className="ludo-color-dot"
              style={{ background: LUDO_COLORS[myColorIndex].hex }}
            />{' '}
            {LUDO_COLORS[myColorIndex].name}
          </>
        )}
      </p>

      {over ? (
        <p className="phone-big">
          {winner?.id === myId ? 'Você venceu! 🏆' : `${winner?.name} venceu! 🏆`}
        </p>
      ) : isMyTurn ? (
        <p className="phone-big">
          {game.dice === null
            ? 'Sua vez! Role o dado 🎲'
            : game.autoPassAt
              ? `Você tirou ${game.dice} — sem jogada válida, a vez vai passar…`
              : `Você tirou ${game.dice}! Escolha o peão.`}
        </p>
      ) : (
        <p className="phone-big">
          Vez de {currentPlayer?.avatar} {currentPlayer?.name ?? '…'}{' '}
          {currentColor && (
            <span
              className="ludo-color-dot"
              style={{ background: currentColor.hex }}
              aria-label={currentColor.name}
            />
          )}
        </p>
      )}

      <div className="ludo-phone-dice">
        <Dice value={game.dice} rollCount={game.rollCount} size={84} />
      </div>

      {isMyTurn && game.dice === null && (
        <button
          type="button"
          className="btn btn-start btn-roll-dice"
          onClick={() => onAction({ type: 'roll-dice' })}
        >
          🎲 Rolar Dado
        </button>
      )}

      {isMyTurn && game.dice !== null && moves.length === 0 && !game.autoPassAt && (
        <button
          type="button"
          className="btn btn-start btn-roll-dice"
          onClick={() => onAction({ type: 'pass-turn' })}
        >
          Passar vez
        </button>
      )}

      {isPlayer && (
        <div className="ludo-pawn-buttons">
          {game.pawns[myId].map((progress, pawn) => {
            const canMove = isMyTurn && moves.includes(pawn)
            const label =
              progress === -1
                ? 'Sair da base'
                : progress + (game.dice ?? 0) === HOME_PROGRESS
                  ? 'Chegar ao fim 🏁'
                  : `Avançar ${game.dice ?? ''}`.trim()
            return (
              <button
                key={pawn}
                type="button"
                className="btn btn-ghost ludo-pawn-btn"
                disabled={!canMove}
                onClick={() => onAction({ type: 'move-pawn', pawn })}
              >
                <span
                  className="ludo-color-dot"
                  style={{ background: LUDO_COLORS[myColorIndex].hex }}
                />
                Peão {pawn + 1} · {pawnStatus(progress)}
                {canMove ? ` — ${label}` : ''}
              </button>
            )
          })}
        </div>
      )}

      {!isPlayer && !over && (
        <p className="muted center">👀 Você está assistindo esta partida.</p>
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
