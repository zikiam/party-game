import { useState } from 'react'
import type { Player } from '../lib/types'

interface Props {
  joinLink: string
  bots: Player[]
  /** Nome do bot que está na vez agora, ou null. */
  botTurnName: string | null
  onAddBot: () => void
  onSimulateBotMove: () => void
  onRemoveBots: () => void
}

/**
 * Painel discreto de testes, só na tela da TV. Fica recolhido num botão
 * pequeno no canto inferior direito para não poluir a tela do jogo.
 * Quando é a vez de um bot, o botão de simular a jogada aparece mesmo
 * com o painel recolhido.
 */
export default function TestPanel({
  joinLink,
  bots,
  botTurnName,
  onAddBot,
  onSimulateBotMove,
  onRemoveBots,
}: Props) {
  const [open, setOpen] = useState(false)

  return (
    <div className="test-panel-wrap">
      {open && (
        <div className="test-panel" role="group" aria-label="Modo Teste">
          <p className="test-panel-title">🧪 Modo Teste</p>
          <button type="button" className="test-btn" onClick={onAddBot}>
            🤖 Adicionar Bot de Teste
          </button>
          <a
            className="test-btn test-btn-link"
            href={joinLink}
            target="_blank"
            rel="noopener noreferrer"
          >
            📱 Abrir Controle em Nova Aba
          </a>
          {bots.length > 0 && (
            <>
              <p className="test-panel-bots">
                Na sala: {bots.map((bot) => `${bot.avatar} ${bot.name}`).join(' · ')}
              </p>
              <button type="button" className="test-btn test-btn-danger" onClick={onRemoveBots}>
                Remover bots
              </button>
            </>
          )}
        </div>
      )}

      {botTurnName && (
        <button
          type="button"
          className="test-simulate-btn"
          onClick={onSimulateBotMove}
        >
          🤖 Simular Jogada do Bot ({botTurnName})
        </button>
      )}

      <button
        type="button"
        className="test-toggle"
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
      >
        🧪 Modo Teste {open ? '▾' : '▴'}
      </button>
    </div>
  )
}
