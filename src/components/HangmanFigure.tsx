/**
 * Boneco da forca em SVG. A forca fica sempre visível e cada erro
 * adiciona uma parte do corpo: cabeça, tronco, braços e pernas.
 */
export default function HangmanFigure({ errors }: { errors: number }) {
  const dead = errors >= 6
  return (
    <svg
      className="hangman-figure"
      viewBox="0 0 220 260"
      role="img"
      aria-label={`Boneco da forca com ${errors} de 6 erros`}
    >
      {/* forca */}
      <g stroke="rgba(255,247,237,0.85)" strokeWidth="8" strokeLinecap="round">
        <line x1="20" y1="245" x2="120" y2="245" />
        <line x1="45" y1="245" x2="45" y2="20" />
        <line x1="45" y1="20" x2="150" y2="20" />
        <line x1="45" y1="55" x2="80" y2="20" strokeWidth="6" />
        <line x1="150" y1="20" x2="150" y2="55" strokeWidth="5" />
      </g>

      <g
        stroke="#ffb340"
        strokeWidth="7"
        strokeLinecap="round"
        fill="none"
        className="hangman-body"
      >
        {errors >= 1 && (
          <circle cx="150" cy="78" r="23" fill="rgba(255,179,64,0.15)" className="body-part" />
        )}
        {errors >= 2 && <line x1="150" y1="101" x2="150" y2="165" className="body-part" />}
        {errors >= 3 && <line x1="150" y1="118" x2="118" y2="145" className="body-part" />}
        {errors >= 4 && <line x1="150" y1="118" x2="182" y2="145" className="body-part" />}
        {errors >= 5 && <line x1="150" y1="165" x2="122" y2="205" className="body-part" />}
        {errors >= 6 && <line x1="150" y1="165" x2="178" y2="205" className="body-part" />}
      </g>

      {/* rostinho */}
      {errors >= 1 && !dead && (
        <g fill="#ffb340">
          <circle cx="142" cy="74" r="3" />
          <circle cx="158" cy="74" r="3" />
          <path
            d="M142 88 Q150 83 158 88"
            stroke="#ffb340"
            strokeWidth="3"
            fill="none"
            strokeLinecap="round"
          />
        </g>
      )}
      {dead && (
        <g stroke="#ff5d8f" strokeWidth="3.5" strokeLinecap="round">
          <line x1="137" y1="69" x2="147" y2="79" />
          <line x1="147" y1="69" x2="137" y2="79" />
          <line x1="153" y1="69" x2="163" y2="79" />
          <line x1="163" y1="69" x2="153" y2="79" />
          <path d="M141 92 Q150 86 159 92" fill="none" />
        </g>
      )}
    </svg>
  )
}
