const PIPS: Record<number, [number, number][]> = {
  1: [[1, 1]],
  2: [
    [0, 0],
    [2, 2],
  ],
  3: [
    [0, 0],
    [1, 1],
    [2, 2],
  ],
  4: [
    [0, 0],
    [0, 2],
    [2, 0],
    [2, 2],
  ],
  5: [
    [0, 0],
    [0, 2],
    [1, 1],
    [2, 0],
    [2, 2],
  ],
  6: [
    [0, 0],
    [0, 2],
    [1, 0],
    [1, 2],
    [2, 0],
    [2, 2],
  ],
}

interface Props {
  value: number | null
  /** Muda a cada rolagem para reiniciar a animação. */
  rollCount: number
  size?: number
}

export default function Dice({ value, rollCount, size = 76 }: Props) {
  return (
    <div
      key={rollCount}
      className={`dice ${value !== null ? 'dice-rolled' : ''}`}
      style={{ width: size, height: size }}
      role="img"
      aria-label={value !== null ? `Dado: ${value}` : 'Dado aguardando rolagem'}
    >
      {value === null ? (
        <span className="dice-question">?</span>
      ) : (
        PIPS[value].map(([row, col], i) => (
          <span
            key={i}
            className="dice-pip"
            style={{
              left: `${18 + col * 32}%`,
              top: `${18 + row * 32}%`,
            }}
          />
        ))
      )}
    </div>
  )
}
