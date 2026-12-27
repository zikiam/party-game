import { useState } from 'react'
import UnoCard from '../components/UnoCard'
import {
  UNO_COLORS,
  colorName,
  isPlayable,
  type UnoCard as UnoCardType,
  type UnoColor,
  type UnoPublicState,
  type UnoState,
} from '../game/uno'
import type { GameAction, Player } from '../lib/types'

interface Props {
  game: UnoPublicState
  players: Player[]
  myId: string
  onAction: (action: GameAction) => void
}

export default function UnoPhone({ game, players, myId, onAction }: Props) {
  const [pendingCard, setPendingCard] = useState<UnoCardType | null>(null)
  const [chosenColor, setChosenColor] = useState<UnoColor | null>(null)

  const isPlayer = game.playerIds.includes(myId)
  const isMyTurn = game.phase === 'playing' && game.currentPlayerId === myId
  const currentPlayer = players.find((p) => p.id === game.currentPlayerId)
  const over = game.phase === 'round-over'

  // Reaproveita a regra de jogabilidade com um estado mínimo equivalente.
  const ruleState = {
    pendingDraw: game.pendingDraw,
    pendingKind: game.pendingKind,
    activeColor: game.activeColor,
    discard: [game.discardTop],
  } as UnoState
  const playableIds = new Set(
    game.myHand
      .filter((card) => isPlayable(ruleState, card))
      .map((card) => card.id),
  )
  const unoMarked = game.unoCalledIds.includes(myId)
  const canMarkUno =
    isPlayer && !over && game.myHand.length >= 1 && game.myHand.length <= 2

  const playCard = (card: UnoCardType, color?: UnoColor, targetId?: string) => {
    onAction({
      type: 'play-card',
      cardId: card.id,
      chosenColor: color,
      swapTargetId: targetId,
    })
    setPendingCard(null)
    setChosenColor(null)
  }

  const handleCardClick = (card: UnoCardType) => {
    if (!isMyTurn || !playableIds.has(card.id)) return
    if (card.color === 'wild') {
      setPendingCard(card)
      setChosenColor(null)
    } else {
      playCard(card)
    }
  }

  return (
    <div className="uno-phone">
      <div className="uno-phone-top">
        <span className={`uno-active-chip uno-active-${game.activeColor}`}>
          Cor ativa: {colorName(game.activeColor)}
        </span>
        <span className="uno-phone-discard">
          <UnoCard card={game.discardTop} size="small" />
        </span>
        {game.pendingDraw > 0 && (
          <span className="uno-pending-chip">⚠️ Comprar {game.pendingDraw} acumulado</span>
        )}
        <span className="uno-direction">
          {game.direction === 1 ? '↻ Horário' : '↺ Anti-horário'}
        </span>
      </div>

      {!isPlayer && !over && (
        <p className="muted center">👀 Você está assistindo esta rodada.</p>
      )}

      {isPlayer && (
        <div className="uno-hand" aria-label="Suas cartas">
          {game.myHand.map((card) => (
            <UnoCard
              key={card.id}
              card={card}
              playable={isMyTurn && playableIds.has(card.id)}
              dimmed={isMyTurn && !playableIds.has(card.id)}
              onClick={() => handleCardClick(card)}
            />
          ))}
          {game.myHand.length === 0 && <p className="phone-big">🏆 Sem cartas!</p>}
        </div>
      )}

      {canMarkUno && (
        <div className="uno-call-row">
          {unoMarked ? (
            <span className="uno-call-done">✅ UNO marcado!</span>
          ) : (
            <button
              type="button"
              className="btn uno-call-btn"
              onClick={() => onAction({ type: 'uno-call' })}
            >
              📣 Marcar UNO!
              {game.myHand.length === 2
                ? ' (antes de jogar a penúltima)'
                : ' (você está com 1 carta!)'}
            </button>
          )}
        </div>
      )}

      <div className="uno-phone-bottom">
        {over ? (
          <span className="uno-turn-note">🏆 Rodada encerrada! Veja o pódio na TV.</span>
        ) : isMyTurn ? (
          <>
            <span className="uno-turn-note uno-turn-mine">
              🎯 Sua vez!
              {game.drawnCardId
                ? ' Jogue uma carta ou passe.'
                : game.pendingDraw > 0
                  ? ' Empilhe ou compre o acumulado.'
                  : ''}
            </span>
            {!game.drawnCardId && (
              <button
                type="button"
                className="btn btn-start btn-compact"
                onClick={() => onAction({ type: 'draw-card' })}
              >
                🃏 Comprar
                {game.pendingDraw > 0 ? ` ${game.pendingDraw} acumulado` : ' 1'}
              </button>
            )}
            <button
              type="button"
              className="btn btn-ghost btn-compact"
              disabled={!game.drawnCardId}
              title={
                game.drawnCardId
                  ? 'Passar a vez'
                  : 'Compre uma carta para habilitar o passar'
              }
              onClick={() => onAction({ type: 'pass-turn' })}
            >
              ⏭️ Passar a vez
            </button>
          </>
        ) : (
          <span className="uno-turn-note">
            Vez de {currentPlayer?.avatar} {currentPlayer?.name ?? '…'}
          </span>
        )}
      </div>
      <p className="muted center uno-phone-message">{game.lastMessage}</p>

      {pendingCard && !chosenColor && (
        <div className="uno-modal" role="dialog" aria-label="Escolher cor">
          <p className="phone-big">Escolha a cor ativa:</p>
          <div className="uno-color-picker">
            {UNO_COLORS.map((color) => (
              <button
                key={color.id}
                type="button"
                className="uno-color-btn"
                style={{ background: color.hex }}
                onClick={() => {
                  if (pendingCard.kind === 'swap' && game.myHand.length > 1) {
                    setChosenColor(color.id)
                  } else {
                    playCard(pendingCard, color.id)
                  }
                }}
              >
                {color.name}
              </button>
            ))}
          </div>
          <button
            type="button"
            className="btn btn-ghost btn-compact"
            onClick={() => setPendingCard(null)}
          >
            Cancelar
          </button>
        </div>
      )}

      {pendingCard && chosenColor && (
        <div className="uno-modal" role="dialog" aria-label="Escolher jogador para trocar de mão">
          <p className="phone-big">
            🔀 Trocar de mão com quem? (cor ativa: {colorName(chosenColor)})
          </p>
          <div className="uno-target-picker">
            {game.playerIds
              .filter((id) => id !== myId)
              .map((id) => {
                const target = players.find((p) => p.id === id)
                return (
                  <button
                    key={id}
                    type="button"
                    className="btn btn-start"
                    onClick={() => playCard(pendingCard, chosenColor, id)}
                  >
                    {target?.avatar} {target?.name ?? 'Jogador'} ·{' '}
                    {game.handCounts[id]} cartas
                  </button>
                )
              })}
          </div>
          <button
            type="button"
            className="btn btn-ghost btn-compact"
            onClick={() => {
              setPendingCard(null)
              setChosenColor(null)
            }}
          >
            Cancelar
          </button>
        </div>
      )}
    </div>
  )
}
