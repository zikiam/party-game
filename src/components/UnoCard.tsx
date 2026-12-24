import { cardDescription, cardLabel, type UnoCard as UnoCardType } from '../game/uno'

interface Props {
  card: UnoCardType
  size?: 'small' | 'medium' | 'large'
  playable?: boolean
  dimmed?: boolean
  onClick?: () => void
}

export default function UnoCard({
  card,
  size = 'medium',
  playable = false,
  dimmed = false,
  onClick,
}: Props) {
  const className = `uno-card uno-card-${card.color} uno-card-${size} ${
    playable ? 'uno-card-playable' : ''
  } ${dimmed ? 'uno-card-dimmed' : ''}`
  const label = cardLabel(card)
  const content = (
    <>
      <span className="uno-card-corner uno-card-corner-tl">{label}</span>
      <span className="uno-card-oval">
        <span className="uno-card-center">{label}</span>
      </span>
      <span className="uno-card-corner uno-card-corner-br">{label}</span>
    </>
  )
  if (onClick) {
    return (
      <button
        type="button"
        className={className}
        onClick={onClick}
        aria-label={cardDescription(card)}
        title={cardDescription(card)}
      >
        {content}
      </button>
    )
  }
  return (
    <div className={className} aria-label={cardDescription(card)} title={cardDescription(card)}>
      {content}
    </div>
  )
}
