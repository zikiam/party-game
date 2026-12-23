import type { Player } from '../lib/types'

interface Props {
  players: Player[]
  scores: Record<string, number>
  currentPlayerId: string | null
  winnerId?: string | null
  compact?: boolean
}

export default function Scoreboard({
  players,
  scores,
  currentPlayerId,
  winnerId,
  compact,
}: Props) {
  const ranked = [...players].sort(
    (a, b) => (scores[b.id] ?? 0) - (scores[a.id] ?? 0) || a.joinedAt - b.joinedAt,
  )
  return (
    <div className={`scoreboard ${compact ? 'scoreboard-compact' : ''}`}>
      <h3>🏆 Placar</h3>
      <ul>
        {ranked.map((player, index) => (
          <li
            key={player.id}
            className={[
              'score-row',
              player.id === currentPlayerId ? 'score-current' : '',
              player.id === winnerId ? 'score-winner' : '',
            ].join(' ')}
            style={{ '--player-color': player.color } as React.CSSProperties}
          >
            <span className="score-position">{index + 1}º</span>
            <span className="score-avatar">{player.avatar}</span>
            <span className="score-name">
              {player.name}
              {player.id === currentPlayerId && <span className="score-turn"> ● vez</span>}
              {player.id === winnerId && ' 👑'}
            </span>
            <span className="score-points">{scores[player.id] ?? 0}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}
