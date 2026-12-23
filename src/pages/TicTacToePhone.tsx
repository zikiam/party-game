import Scoreboard from '../components/Scoreboard'
import TicTacToeBoard from '../components/TicTacToeBoard'
import type { TicTacToePublicState } from '../game/tictactoe'
import type { GameAction, Player } from '../lib/types'

interface Props {
  game: TicTacToePublicState
  players: Player[]
  myId: string
  onAction: (action: GameAction) => void
}

export default function TicTacToePhone({ game, players, myId, onAction }: Props) {
  const myMark = game.marks.X === myId ? 'X' : game.marks.O === myId ? 'O' : null
  const isMyTurn = game.phase === 'playing' && game.currentPlayerId === myId
  const currentPlayer = players.find((p) => p.id === game.currentPlayerId)
  const winner = players.find((p) => p.id === game.winnerId)
  const xPlayer = players.find((p) => p.id === game.marks.X)
  const oPlayer = players.find((p) => p.id === game.marks.O)

  return (
    <div className="hangman-phone">
      <p className="game-category">
        ❌⭕ Jogo da Velha · Partida {game.round}
      </p>
      <p className="muted center ttt-duel">
        <span className="ttt-x-text">X</span> {xPlayer?.avatar} {xPlayer?.name ?? '—'}
        {'  ×  '}
        <span className="ttt-o-text">O</span> {oPlayer?.avatar} {oPlayer?.name ?? '—'}
      </p>

      <TicTacToeBoard
        board={game.board}
        winningLine={game.winningLine}
        disabled={!isMyTurn}
        onCellClick={
          myMark
            ? (cell) => onAction({ type: 'place-mark', cell })
            : undefined
        }
      />

      {game.phase === 'round-over' && (
        <>
          <p className="phone-big">
            {game.draw
              ? 'Deu velha! 🤝'
              : winner?.id === myId
                ? 'Você venceu! 🏆'
                : `${winner?.name ?? 'Alguém'} venceu! 🏆`}
          </p>
          <p className="muted center">Aguardando a TV iniciar a próxima partida…</p>
        </>
      )}

      {game.phase === 'playing' && isMyTurn && (
        <p className="phone-big">Sua vez! Toque numa casa para jogar {myMark}. 🎯</p>
      )}

      {game.phase === 'playing' && !isMyTurn && myMark && (
        <p className="phone-big">
          Vez de {currentPlayer?.avatar} {currentPlayer?.name ?? '…'}
        </p>
      )}

      {game.phase === 'playing' && !myMark && (
        <p className="phone-big">
          {game.queue[2] === myId
            ? '👀 Você está assistindo — e é o próximo a entrar! 🎉'
            : `👀 Você está assistindo — vez de ${currentPlayer?.avatar ?? ''} ${
                currentPlayer?.name ?? '…'
              }`}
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
