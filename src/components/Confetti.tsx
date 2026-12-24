import { useMemo } from 'react'

const COLORS = ['#e5484d', '#30a46c', '#f5b301', '#3e7bfa', '#ff5d8f', '#9b5de5']

/** Chuva de confetes sobre o tabuleiro quando um peão chega ao fim. */
export default function Confetti() {
  const pieces = useMemo(
    () =>
      Array.from({ length: 70 }, (_, i) => ({
        id: i,
        left: Math.random() * 100,
        delay: Math.random() * 0.45,
        duration: 1.7 + Math.random() * 1.1,
        color: COLORS[i % COLORS.length],
        drift: -60 + Math.random() * 120,
        spin: 360 + Math.random() * 720,
        round: Math.random() > 0.6,
        size: 7 + Math.random() * 7,
      })),
    [],
  )
  return (
    <div className="confetti" aria-hidden="true">
      <span className="confetti-pop">🎉</span>
      {pieces.map((piece) => (
        <span
          key={piece.id}
          className="confetti-piece"
          style={
            {
              left: `${piece.left}%`,
              width: piece.size,
              height: piece.round ? piece.size : piece.size * 0.45,
              background: piece.color,
              borderRadius: piece.round ? '50%' : '2px',
              animationDelay: `${piece.delay}s`,
              animationDuration: `${piece.duration}s`,
              '--confetti-drift': `${piece.drift}px`,
              '--confetti-spin': `${piece.spin}deg`,
            } as React.CSSProperties
          }
        />
      ))}
    </div>
  )
}
