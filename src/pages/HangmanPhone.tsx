import { useState } from 'react'
import HangmanFigure from '../components/HangmanFigure'
import Scoreboard from '../components/Scoreboard'
import type { HangmanPublicState } from '../game/hangman'
import type { GameAction, Player } from '../lib/types'

const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('')

interface Props {
  game: HangmanPublicState
  players: Player[]
  myId: string
  onAction: (action: GameAction) => void
}

export default function HangmanPhone({ game, players, myId, onAction }: Props) {
  const [wordGuess, setWordGuess] = useState('')
  const isMyTurn = game.phase === 'playing' && game.currentPlayerId === myId
  const currentPlayer = players.find((p) => p.id === game.currentPlayerId)
  const winner = players.find((p) => p.id === game.winnerId)
  const myErrors = game.errorsByPlayer[myId] ?? 0
  const iAmEliminated = myErrors >= game.maxErrors

  const submitWordGuess = () => {
    const word = wordGuess.trim()
    if (!word) return
    onAction({ type: 'guess-word', word })
    setWordGuess('')
  }

  return (
    <div className="hangman-phone">
      <p className="game-category">
        🪢 Forca · Rodada {game.round} · Dica: <strong>{game.category}</strong>
      </p>

      <div className="word-slots word-slots-phone" aria-label="Palavra secreta">
        {game.maskedWord.map((letter, i) => (
          <span key={i} className={`word-slot ${letter ? 'word-slot-filled' : ''}`}>
            {letter ?? ''}
          </span>
        ))}
      </div>

      <div className="phone-figure">
        <HangmanFigure errors={myErrors} />
        <p className="muted center">
          Seu boneco: {myErrors}/{game.maxErrors} erros
          {game.wrongLetters.length > 0 && <> · Erradas: {game.wrongLetters.join(' ')}</>}
        </p>
        {players.length > 1 && (
          <p className="muted center rivals-line">
            {players
              .filter((p) => p.id !== myId)
              .map(
                (p) =>
                  `${p.avatar} ${p.name}: ${game.errorsByPlayer[p.id] ?? 0}/${game.maxErrors}${
                    (game.errorsByPlayer[p.id] ?? 0) >= game.maxErrors ? ' 😵' : ''
                  }`,
              )
              .join(' · ')}
          </p>
        )}
      </div>

      {game.phase === 'round-over' && (
        <>
          <p className="phone-big">
            {winner
              ? winner.id === myId
                ? 'Você venceu a rodada! 🏆'
                : `${winner.name} venceu a rodada! 🏆`
              : 'Todos foram enforcados! 😵'}
          </p>
          <p className="muted center">
            A palavra era <strong>{game.revealedWord}</strong>. Aguardando a TV iniciar a
            próxima rodada…
          </p>
        </>
      )}

      {game.phase === 'playing' && isMyTurn && (
        <>
          <p className="phone-big">Sua vez! 🎯</p>
          <div className="keyboard" role="group" aria-label="Teclado de letras">
            {LETTERS.map((letter) => {
              const used = game.usedLetters.includes(letter)
              const wrong = game.wrongLetters.includes(letter)
              return (
                <button
                  key={letter}
                  className={`key ${used ? (wrong ? 'key-wrong' : 'key-right') : ''}`}
                  disabled={used}
                  onClick={() => onAction({ type: 'guess-letter', letter })}
                >
                  {letter}
                </button>
              )
            })}
          </div>

          <form
            className="word-guess"
            onSubmit={(e) => {
              e.preventDefault()
              submitWordGuess()
            }}
          >
            <input
              value={wordGuess}
              onChange={(e) => setWordGuess(e.target.value.toUpperCase().slice(0, 24))}
              placeholder="Chutar a palavra inteira (+50)"
              autoCapitalize="characters"
              autoComplete="off"
            />
            <button className="btn btn-start btn-guess" type="submit" disabled={!wordGuess.trim()}>
              Chutar
            </button>
          </form>
          <p className="muted center">Errar a palavra desenha no seu boneco e passa a vez. Acertar a letra mantém a vez!</p>
        </>
      )}

      {game.phase === 'playing' && !isMyTurn && (
        <p className="phone-big">
          {iAmEliminated
            ? 'Você foi enforcado! 😵 Assista ao resto da rodada.'
            : currentPlayer
              ? `Vez de ${currentPlayer.avatar} ${currentPlayer.name}`
              : 'Aguardando jogadores…'}
        </p>
      )}

      <Scoreboard
        players={players}
        scores={game.scores}
        currentPlayerId={game.phase === 'playing' ? game.currentPlayerId : null}
        winnerId={game.winnerId}
        compact
      />
    </div>
  )
}
