import { useCallback, useEffect, useRef, useState } from 'react'
import { QRCodeSVG } from 'qrcode.react'
import BattleshipBoard from '../components/BattleshipBoard'
import Confetti from '../components/Confetti'
import Dice from '../components/Dice'
import UnoCard from '../components/UnoCard'
import Countdown from '../components/Countdown'
import SerpentesBoard from '../components/SerpentesBoard'
import HangmanFigure from '../components/HangmanFigure'
import LudoBoard from '../components/LudoBoard'
import Scoreboard from '../components/Scoreboard'
import TestPanel from '../components/TestPanel'
import TicTacToeBoard from '../components/TicTacToeBoard'
import {
  applyGuess,
  createRound,
  nextPlayerId,
  nextAlivePlayerId,
  isEliminated,
  MAX_ERRORS,
  toPublicState,
  type HangmanState,
} from '../game/hangman'
import {
  applyClearFleet,
  applyConfirmFleet,
  applyPlacement,
  applyRandomFleet,
  applyRemoveShip,
  applyShot,
  createBattleshipMatch,
  toBattleshipPublicState,
  TOTAL_PARTS,
  type BattleshipState,
} from '../game/battleship'
import {
  applyMove as applyLudoMove,
  applyPass as applyLudoPass,
  applyRoll as applyLudoRoll,
  createLudoMatch,
  validMoves as ludoValidMoves,
  HOME_PROGRESS,
  LUDO_COLORS,
  type LudoState,
} from '../game/ludo'
import {
  applyUnoCall,
  applyUnoDraw,
  applyUnoPass,
  applyUnoPlay,
  colorName as unoColorName,
  createUnoMatch,
  playableCards as unoPlayableCards,
  toUnoPublicState,
  UNO_COLORS,
  type UnoState,
} from '../game/uno'
import {
  applySenhaCorrect,
  applySenhaEndTurn,
  applySenhaSkip,
  createSenhaMatch,
  dicaIdOf,
  toSenhaPublicState,
  SENHA_TARGET_POINTS,
  type SenhaState,
} from '../game/senha'
import {
  applyTabuBuzz,
  applyTabuCorrect,
  applyTabuEndTurn,
  applyTabuSkip,
  createTabuMatch,
  fiscalIdsOf,
  mestreIdOf,
  toTabuPublicState,
  TABU_TARGET_POINTS,
  type TabuState,
} from '../game/tabu'
import {
  applyPerfilGuess,
  applyPerfilNextHint,
  applyPerfilValidate,
  createPerfilRound,
  toPerfilPublicState,
  PERFIL_TOTAL_ROUNDS,
  type PerfilState,
} from '../game/perfil'
import {
  applySerpentesRoll,
  createSerpentesMatch,
  type SerpentesState,
} from '../game/serpentes'
import {
  applyAnswerVote,
  applyEndRound,
  applyGuessVote,
  applyPassTurn,
  applyStartGuess,
  createQuemMatch,
  toQuemPublicState,
  type QuemState,
} from '../game/quem'
import {
  applyFlip,
  createMemoryMatch,
  resolveMismatch,
  toMemoryPublicState,
  MISMATCH_REVEAL_MS,
  type MemoryState,
} from '../game/memory'
import {
  applyMove,
  createMatch,
  nextQueue,
  type TicTacToeState,
} from '../game/tictactoe'
import { createHost, transportName } from '../lib/transport'
import {
  RoomCodeTakenError,
  generateRoomCode,
  joinUrl,
  type ConnStatus,
  type GameAction,
  type HostSession,
  type Player,
  type RoomState,
} from '../lib/types'

const CODE_KEY = 'party:host-code'

const BOT_AVATARS = ['😈', '🤖', '👻', '😎', '🐶', '🐱', '🐻', '🦁', '🐼', '🐯', '🦅', '🦄', '😇', '🥷🏻', '🚀']
const BOT_COLORS = [
  '#ff5d8f', '#ffb340', '#ffd93d', '#6bcb77',
  '#4cc9f0', '#4361ee', '#9b5de5', '#f15bb5',
]
/** Letras por frequência no português, para o bot não chutar só consoante rara. */
const BOT_LETTER_ORDER = 'AEOSRINDMUTCLPVGHQBFZJXKWY'.split('')

function initialCode(): string {
  const saved = sessionStorage.getItem(CODE_KEY)
  if (saved && /^[A-Z]{4}$/.test(saved)) return saved
  const code = generateRoomCode()
  sessionStorage.setItem(CODE_KEY, code)
  return code
}

const STATUS_LABEL: Record<ConnStatus, string> = {
  connecting: 'Criando a sala…',
  online: 'Sala aberta',
  reconnecting: 'Reconectando…',
  'not-found': 'Sala não encontrada',
  error: 'Erro de conexão',
}

type SelectedGame = 'forca' | 'velha' | 'memoria' | 'batalha' | 'ludo' | 'quem' | 'uno' | 'senha' | 'tabu' | 'perfil' | 'serpentes'
type AnyGameState =
  | HangmanState
  | TicTacToeState
  | MemoryState
  | BattleshipState
  | LudoState
  | QuemState
  | UnoState
  | SenhaState
  | TabuState
  | PerfilState
  | SerpentesState

const GAME_MENU: {
  id: SelectedGame
  emoji: string
  name: string
  description: string
  minPlayers: number
}[] = [
  {
    id: 'forca',
    emoji: '🪢',
    name: 'Jogo da Forca',
    description: 'Adivinhe a palavra letra por letra',
    minPlayers: 1,
  },
  {
    id: 'velha',
    emoji: '❌⭕',
    name: 'Jogo da Velha',
    description: 'Duelo clássico para 2 jogadores',
    minPlayers: 2,
  },
  {
    id: 'batalha',
    emoji: '⚓',
    name: 'Batalha Naval',
    description: 'Afunde a frota do adversário',
    minPlayers: 2,
  },
  {
    id: 'ludo',
    emoji: '🎲',
    name: 'Ludo',
    description: 'Corrida de peões para 2 a 4 jogadores',
    minPlayers: 2,
  },
  {
    id: 'quem',
    emoji: '🤔',
    name: 'Quem sou eu?',
    description: 'Descubra sua palavra secreta perguntando',
    minPlayers: 2,
  },
  {
    id: 'uno',
    emoji: '🃏',
    name: 'Uno',
    description: 'Zere a mão primeiro, com acúmulo e troca de mãos',
    minPlayers: 2,
  },
  {
    id: 'senha',
    emoji: '🔐',
    name: 'Mega Senha',
    description: '2 contra 2: dicas por voz contra o relógio',
    minPlayers: 4,
  },
  {
    id: 'tabu',
    emoji: '🚫',
    name: 'O Mestre / Tabu',
    description: 'Dicas sem falar as palavras proibidas',
    minPlayers: 4,
  },
  {
    id: 'perfil',
    emoji: '🃏',
    name: 'Perfil / Dicas',
    description: 'Dicas em cascata: acerte cedo, ganhe mais',
    minPlayers: 2,
  },
  {
    id: 'serpentes',
    emoji: '🐍',
    name: 'Escadas e Serpentes',
    description: 'Suba escadas, fuja das serpentes até a casa 100',
    minPlayers: 2,
  },
  {
    id: 'memoria',
    emoji: '🃏',
    name: 'Jogo da Memória',
    description: 'Encontre os 18 pares de emojis',
    minPlayers: 1,
  },
]

export default function TvPage() {
  const [code, setCode] = useState(initialCode)
  const [players, setPlayers] = useState<Player[]>([])
  const [status, setStatus] = useState<ConnStatus>('connecting')
  const [roomState, setRoomState] = useState<RoomState>('lobby')
  const [copied, setCopied] = useState(false)
  const [game, setGame] = useState<AnyGameState | null>(null)
  const [selectedGame, setSelectedGame] = useState<SelectedGame>('forca')
  const [bots, setBots] = useState<Player[]>([])
  const sessionRef = useRef<HostSession | null>(null)
  const retriesRef = useRef(0)
  // Espelhos em ref para os callbacks do transporte nunca lerem estado velho.
  const playersRef = useRef<Player[]>([])
  const realPlayersRef = useRef<Player[]>([])
  const botsRef = useRef<Player[]>([])
  const botCounterRef = useRef(0)
  const ludoHomeCountRef = useRef(0)
  const [confettiBurst, setConfettiBurst] = useState(0)
  const [quemArtSeq, setQuemArtSeq] = useState(0)
  const quemArtShownRef = useRef(0)
  const [unoArtSeq, setUnoArtSeq] = useState(0)
  const unoArtShownRef = useRef(0)
  const tabuArtShownRef = useRef(0)
  const gameRef = useRef<AnyGameState | null>(null)
  const menuRef = useRef<HTMLDivElement | null>(null)

  const updateGame = useCallback((next: AnyGameState | null) => {
    gameRef.current = next
    setGame(next)
    sessionRef.current?.broadcastGame(
      next
        ? next.game === 'forca'
          ? toPublicState(next)
          : next.game === 'memoria'
            ? toMemoryPublicState(next)
            : next.game === 'batalha'
              ? toBattleshipPublicState(next)
              : next.game === 'quem'
                ? toQuemPublicState(next)
                : next.game === 'uno'
                  ? toUnoPublicState(next)
                  : next.game === 'senha'
                    ? toSenhaPublicState(next)
                    : next.game === 'tabu'
                      ? toTabuPublicState(next)
                      : next.game === 'perfil'
                        ? toPerfilPublicState(next)
                        : next
        : null,
    )
    if (next?.game === 'batalha') {
      // Cada duelista recebe, numa mensagem separada, só os próprios navios.
      for (const id of next.duelists) {
        sessionRef.current?.sendGameTo(id, toBattleshipPublicState(next, id))
      }
    }
    if (next?.game === 'quem') {
      // Cada jogador recebe as palavras dos outros, nunca a própria.
      for (const id of next.playerIds) {
        sessionRef.current?.sendGameTo(id, toQuemPublicState(next, id))
      }
    }
    if (next?.game === 'uno') {
      // Cada jogador recebe só a própria mão.
      for (const id of next.playerIds) {
        sessionRef.current?.sendGameTo(id, toUnoPublicState(next, id))
      }
    }
    if (next?.game === 'senha') {
      // A senha só vai para o celular do jogador Dica.
      for (const id of next.playerIds) {
        sessionRef.current?.sendGameTo(id, toSenhaPublicState(next, id))
      }
    }
    if (next?.game === 'tabu') {
      // A carta só vai para Mestre e Fiscais.
      for (const id of next.playerIds) {
        sessionRef.current?.sendGameTo(id, toTabuPublicState(next, id))
      }
    }
  }, [])

  const handleAction = useCallback(
    (playerId: string, action: GameAction) => {
      const current = gameRef.current
      if (!current) return
      const next =
        current.game === 'forca'
          ? action.type === 'guess-letter' || action.type === 'guess-word'
            ? applyGuess(current, playerId, action, playersRef.current)
            : null
          : current.game === 'velha'
            ? action.type === 'place-mark'
              ? applyMove(current, playerId, action.cell, playersRef.current)
              : null
            : current.game === 'memoria'
              ? action.type === 'flip-card'
                ? applyFlip(current, playerId, action.card, playersRef.current)
                : null
              : current.game === 'ludo'
                ? action.type === 'roll-dice'
                  ? applyLudoRoll(current, playerId, playersRef.current)
                  : action.type === 'move-pawn'
                    ? applyLudoMove(current, playerId, action.pawn, playersRef.current)
                    : action.type === 'pass-turn'
                      ? applyLudoPass(current, playerId, playersRef.current)
                      : null
                : current.game === 'serpentes'
                  ? action.type === 'roll-dice'
                    ? applySerpentesRoll(current, playerId, playersRef.current)
                    : null
                  : current.game === 'perfil'
                  ? action.type === 'perfil-guess'
                    ? applyPerfilGuess(current, playerId, action.text, playersRef.current)
                    : null
                  : current.game === 'tabu'
                  ? action.type === 'tabu-correct'
                    ? applyTabuCorrect(current, playerId, playersRef.current)
                    : action.type === 'tabu-skip'
                      ? applyTabuSkip(current, playerId, playersRef.current)
                      : action.type === 'tabu-buzz'
                        ? applyTabuBuzz(current, playerId, playersRef.current)
                        : action.type === 'tabu-end'
                          ? applyTabuEndTurn(current, playersRef.current)
                          : null
                  : current.game === 'senha'
                  ? action.type === 'senha-correct'
                    ? applySenhaCorrect(current, playerId, playersRef.current)
                    : action.type === 'senha-skip'
                      ? applySenhaSkip(current, playerId, playersRef.current)
                      : action.type === 'senha-end'
                        ? applySenhaEndTurn(current, playersRef.current)
                        : null
                  : current.game === 'uno'
                  ? action.type === 'play-card'
                    ? applyUnoPlay(
                        current,
                        playerId,
                        action.cardId,
                        playersRef.current,
                        action.chosenColor,
                        action.swapTargetId,
                      )
                    : action.type === 'draw-card'
                      ? applyUnoDraw(current, playerId, playersRef.current)
                      : action.type === 'pass-turn'
                        ? applyUnoPass(current, playerId, playersRef.current)
                        : action.type === 'uno-call'
                          ? applyUnoCall(current, playerId, playersRef.current)
                          : null
                  : current.game === 'quem'
                  ? action.type === 'pass-turn'
                    ? applyPassTurn(current, playerId, playersRef.current)
                    : action.type === 'vote-answer'
                      ? applyAnswerVote(current, playerId, action.vote, playersRef.current)
                      : action.type === 'start-guess'
                        ? applyStartGuess(current, playerId, playersRef.current)
                        : action.type === 'vote-guess'
                          ? applyGuessVote(
                              current,
                              playerId,
                              action.correct,
                              playersRef.current,
                            )
                          : null
                  : action.type === 'fire-shot'
                ? applyShot(current, playerId, action.cell, playersRef.current)
                : action.type === 'place-ship'
                  ? applyPlacement(
                      current,
                      playerId,
                      action.size,
                      action.cell,
                      action.horizontal,
                    )
                  : action.type === 'remove-ship'
                    ? applyRemoveShip(current, playerId, action.size)
                    : action.type === 'random-fleet'
                      ? applyRandomFleet(current, playerId)
                      : action.type === 'clear-fleet'
                        ? applyClearFleet(current, playerId)
                        : action.type === 'confirm-fleet'
                          ? applyConfirmFleet(current, playerId, playersRef.current)
                          : null
      if (next) updateGame(next)
    },
    [updateGame],
  )

  /** Junta jogadores reais + bots de teste numa lista só (ordem de entrada). */
  const syncPlayers = useCallback(() => {
    const merged = [...realPlayersRef.current, ...botsRef.current].sort(
      (a, b) => a.joinedAt - b.joinedAt,
    )
    playersRef.current = merged
    setPlayers(merged)
    // Se quem estava na vez da Forca saiu, passa a vez para o próximo.
    const current = gameRef.current
    if (
      current &&
      current.game === 'forca' &&
      current.phase === 'playing' &&
      current.currentPlayerId &&
      !merged.some((player) => player.id === current.currentPlayerId) &&
      merged.length > 0
    ) {
      const nextId = nextAlivePlayerId(merged, current.errorsByPlayer, current.currentPlayerId)
      const nextPlayer = merged.find((player) => player.id === nextId)
      updateGame(
        nextId
          ? {
              ...current,
              currentPlayerId: nextId,
              lastMessage: `Um jogador saiu. Vez de ${nextPlayer?.name ?? ''}.`,
            }
          : {
              ...current,
              phase: 'round-over',
              currentPlayerId: null,
              winnerId: null,
              lastMessage: `Ninguém restou na disputa. ${current.words.length === 2 ? 'As palavras eram' : 'A palavra era'} ${current.words.join(' + ')}.`,
            },
      )
    }
    if (
      current &&
      current.game === 'memoria' &&
      current.phase === 'playing' &&
      current.currentPlayerId &&
      !merged.some((player) => player.id === current.currentPlayerId) &&
      merged.length > 0
    ) {
      const nextId = nextPlayerId(merged, null)
      const nextPlayer = merged.find((player) => player.id === nextId)
      updateGame({
        ...current,
        flipped: [],
        currentPlayerId: nextId,
        lastMessage: `Um jogador saiu. Vez de ${nextPlayer?.name ?? ''}.`,
      })
    }
    if (current?.game === 'batalha') {
      for (const id of current.duelists) {
        sessionRef.current?.sendGameTo(id, toBattleshipPublicState(current, id))
      }
    }
    if (current?.game === 'quem') {
      for (const id of current.playerIds) {
        sessionRef.current?.sendGameTo(id, toQuemPublicState(current, id))
      }
    }
    if (current?.game === 'uno') {
      for (const id of current.playerIds) {
        sessionRef.current?.sendGameTo(id, toUnoPublicState(current, id))
      }
    }
    if (current?.game === 'senha') {
      for (const id of current.playerIds) {
        sessionRef.current?.sendGameTo(id, toSenhaPublicState(current, id))
      }
    }
    if (current?.game === 'tabu') {
      for (const id of current.playerIds) {
        sessionRef.current?.sendGameTo(id, toTabuPublicState(current, id))
      }
    }
    return merged
  }, [updateGame])

  const addBot = useCallback(() => {
    botCounterRef.current += 1
    const bot: Player = {
      id: `bot-${botCounterRef.current}-${Math.random().toString(36).slice(2, 8)}`,
      name: `Bot ${botCounterRef.current}`,
      avatar: BOT_AVATARS[Math.floor(Math.random() * BOT_AVATARS.length)],
      color: BOT_COLORS[Math.floor(Math.random() * BOT_COLORS.length)],
      joinedAt: Date.now(),
    }
    botsRef.current = [...botsRef.current, bot]
    setBots(botsRef.current)
    syncPlayers()
  }, [syncPlayers])

  const removeBots = useCallback(() => {
    const botIds = new Set(botsRef.current.map((bot) => bot.id))
    botsRef.current = []
    setBots([])
    syncPlayers()
    // Se um bot era X ou O na Velha, a partida não tem como continuar.
    const current = gameRef.current
    if (
      current &&
      ((current.game === 'velha' &&
        (botIds.has(current.marks.X) || botIds.has(current.marks.O))) ||
        (current.game === 'batalha' &&
          current.duelists.some((id) => botIds.has(id))) ||
        (current.game === 'ludo' &&
          current.playerIds.some((id) => botIds.has(id))) ||
        (current.game === 'quem' &&
          current.playerIds.some((id) => botIds.has(id))) ||
        (current.game === 'uno' &&
          current.playerIds.some((id) => botIds.has(id))) ||
        (current.game === 'senha' &&
          current.playerIds.some((id) => botIds.has(id))) ||
        (current.game === 'tabu' &&
          current.playerIds.some((id) => botIds.has(id))) ||
        (current.game === 'perfil' &&
          current.playerIds.some((id) => botIds.has(id))) ||
        (current.game === 'serpentes' &&
          current.playerIds.some((id) => botIds.has(id))))
    ) {
      updateGame(null)
      setRoomState('lobby')
      sessionRef.current?.setRoomState('lobby')
    }
  }, [syncPlayers, updateGame])

  const simulateBotMove = useCallback(() => {
    const current = gameRef.current
    if (!current) return
    // Batalha Naval: na fase de posicionamento, o bot monta a frota ao
    // acaso e confirma; depois atira normalmente.
    if (current.game === 'batalha' && current.phase === 'placing') {
      const botId = current.duelists.find(
        (id) => !current.ready[id] && botsRef.current.some((bot) => bot.id === id),
      )
      if (!botId) return
      handleAction(botId, { type: 'random-fleet' })
      handleAction(botId, { type: 'confirm-fleet' })
      return
    }
    // Quem sou eu?: bot na vez passa; fora da vez responde SIM/NÃO;
    // na validação do chute, vota Acertou/Errou.
    if (current.game === 'quem' && current.phase !== 'round-over') {
      const isBot = (id: string) => botsRef.current.some((bot) => bot.id === id)
      if (current.phase === 'guessing') {
        const voter = current.playerIds.find(
          (id) => id !== current.guesserId && isBot(id) && !(id in current.guessVotes),
        )
        if (voter) {
          handleAction(voter, { type: 'vote-guess', correct: Math.random() > 0.5 })
        }
        return
      }
      // Primeiro os bots da mesa respondem; com todos os votos dados,
      // o bot da vez passa. Assim dá para ver os votos subindo na TV.
      const voter = current.playerIds.find(
        (id) => id !== current.currentPlayerId && isBot(id) && !(id in current.votes),
      )
      if (voter) {
        handleAction(voter, {
          type: 'vote-answer',
          vote: Math.random() > 0.5 ? 'sim' : 'nao',
        })
        return
      }
      if (isBot(current.currentPlayerId)) {
        handleAction(current.currentPlayerId, { type: 'pass-turn' })
      }
      return
    }
    // Escadas e Serpentes: bot rola o dado.
    if (current.game === 'serpentes') {
      if (current.phase !== 'playing') return
      if (!botsRef.current.some((bot) => bot.id === current.currentPlayerId)) return
      handleAction(current.currentPlayerId, { type: 'roll-dice' })
      return
    }
    // Perfil: bot chuta (às vezes acerta), avança dica ou o host resolve.
    if (current.game === 'perfil') {
      const isBot = (id: string) => botsRef.current.some((bot) => bot.id === id)
      if (current.phase === 'validating') {
        // Host rejeita chute que não bateu exato.
        const next = applyPerfilValidate(current, false, playersRef.current)
        if (next) updateGame(next)
        return
      }
      if (current.phase !== 'playing') return
      const botId = current.playerIds.find(
        (id) => isBot(id) && !current.blockedIds.includes(id),
      )
      if (!botId) return
      const roll = Math.random()
      if (roll < 0.35) {
        const next = applyPerfilNextHint(current, playersRef.current)
        if (next) updateGame(next)
      } else if (roll < 0.6) {
        handleAction(botId, { type: 'perfil-guess', text: current.card.answer })
      } else {
        handleAction(botId, { type: 'perfil-guess', text: 'Não sei' })
      }
      return
    }
    // Tabu: bot Mestre acerta/pula/encerra; bot Fiscal às vezes buzina.
    if (current.game === 'tabu') {
      if (current.phase !== 'playing') return
      const isBot = (id: string) => botsRef.current.some((bot) => bot.id === id)
      const fiscalBot = fiscalIdsOf(current).find(isBot)
      const mestreId = mestreIdOf(current)
      if (fiscalBot && Math.random() < 0.3) {
        handleAction(fiscalBot, { type: 'tabu-buzz' })
        return
      }
      if (!isBot(mestreId)) return
      const roll = Math.random()
      if (roll < 0.65) handleAction(mestreId, { type: 'tabu-correct' })
      else if (roll < 0.85 && current.skipsLeft > 0)
        handleAction(mestreId, { type: 'tabu-skip' })
      else handleAction(mestreId, { type: 'tabu-end' })
      return
    }
    // Mega Senha: o bot Dica acerta, pula ou encerra o turno.
    if (current.game === 'senha') {
      if (current.phase !== 'playing') return
      const dicaId = dicaIdOf(current)
      if (!botsRef.current.some((bot) => bot.id === dicaId)) return
      const roll = Math.random()
      if (roll < 0.65) {
        handleAction(dicaId, { type: 'senha-correct' })
      } else if (roll < 0.85 && current.skipsLeft > 0) {
        handleAction(dicaId, { type: 'senha-skip' })
      } else {
        handleAction(dicaId, { type: 'senha-end' })
      }
      return
    }
    if (current.phase !== 'playing') return
    const botId = current.currentPlayerId
    if (!botId || !botsRef.current.some((bot) => bot.id === botId)) return

    if (current.game === 'uno') {
      // Bots marcam UNO assim que ficam com 1 carta (mesmo fora da vez).
      for (const id of current.playerIds) {
        if (
          botsRef.current.some((bot) => bot.id === id) &&
          current.hands[id]?.length === 1 &&
          !current.unoCalledIds.includes(id)
        ) {
          handleAction(id, { type: 'uno-call' })
        }
      }
      const fresh = gameRef.current
      const playable =
        fresh && fresh.game === 'uno'
          ? unoPlayableCards(fresh, botId)
          : unoPlayableCards(current, botId)
      if (playable.length === 0) {
        // Já comprou nesta vez e continua sem jogada: passa.
        handleAction(botId, {
          type: current.drawnCardId ? 'pass-turn' : 'draw-card',
        })
        return
      }
      const card = playable[Math.floor(Math.random() * playable.length)]
      const colors = UNO_COLORS.map((c) => c.id)
      const targets = current.playerIds.filter((id) => id !== botId)
      handleAction(botId, {
        type: 'play-card',
        cardId: card.id,
        chosenColor:
          card.color === 'wild'
            ? colors[Math.floor(Math.random() * colors.length)]
            : undefined,
        swapTargetId:
          card.kind === 'swap' && targets.length > 0
            ? targets[Math.floor(Math.random() * targets.length)]
            : undefined,
      })
    } else if (current.game === 'forca') {
      const untried = BOT_LETTER_ORDER.filter(
        (letter) => !current.usedLetters.includes(letter),
      )
      if (untried.length === 0) return
      const candidates = untried.slice(0, 4)
      const letter = candidates[Math.floor(Math.random() * candidates.length)]
      handleAction(botId, { type: 'guess-letter', letter })
    } else if (current.game === 'batalha') {
      const opponentId = current.duelists.find((id) => id !== botId)!
      const shots = current.boards[opponentId].incomingShots
      const options = Array.from({ length: 64 }, (_, cell) => cell).filter(
        (cell) => !shots[cell],
      )
      if (options.length === 0) return
      const cell = options[Math.floor(Math.random() * options.length)]
      handleAction(botId, { type: 'fire-shot', cell })
    } else if (current.game === 'ludo') {
      const finishBotTurn = () => {
        const state = gameRef.current
        if (!state || state.game !== 'ludo' || state.phase !== 'playing') return
        if (state.currentPlayerId !== botId || state.dice === null) return
        const moves = ludoValidMoves(state, botId)
        if (moves.length === 0) return // a TV passa a vez após 2s de dado
        else handleAction(botId, { type: 'move-pawn', pawn: moves[0] })
      }
      if (current.dice === null) {
        handleAction(botId, { type: 'roll-dice' })
        // Um clique = jogada inteira: move logo depois de mostrar o dado.
        window.setTimeout(finishBotTurn, 650)
      } else {
        finishBotTurn()
      }
    } else if (current.game === 'memoria') {
      const flipRandomCard = () => {
        const state = gameRef.current
        if (!state || state.game !== 'memoria' || state.phase !== 'playing') return
        if (state.currentPlayerId !== botId || state.flipped.length >= 2) return
        const options = state.cards
          .map((card, index) => ({ card, index }))
          .filter(({ card, index }) => !card.matchedBy && !state.flipped.includes(index))
          .map(({ index }) => index)
        if (options.length === 0) return
        const card = options[Math.floor(Math.random() * options.length)]
        handleAction(botId, { type: 'flip-card', card })
      }
      const wasFirstCard = current.flipped.length === 0
      flipRandomCard()
      // Um clique = a jogada inteira: a segunda carta vem logo depois,
      // para dar tempo de ver a primeira na TV.
      if (wasFirstCard) window.setTimeout(flipRandomCard, 700)
    } else if (current.game === 'velha') {
      const empty = current.board
        .map((cell, index) => (cell ? -1 : index))
        .filter((index) => index >= 0)
      if (empty.length === 0) return
      const cell = empty[Math.floor(Math.random() * empty.length)]
      handleAction(botId, { type: 'place-mark', cell })
    }
  }, [handleAction])

  useEffect(() => {
    let cancelled = false
    setPlayers([])
    playersRef.current = []
    realPlayersRef.current = []
    botsRef.current = []
    setBots([])
    setRoomState('lobby')
    setStatus('connecting')
    gameRef.current = null
    setGame(null)

    createHost(code, {
      onPlayers: (list) => {
        if (cancelled) return
        realPlayersRef.current = list
        syncPlayers()
      },
      onStatus: (s) => {
        if (!cancelled) setStatus(s)
      },
      onAction: handleAction,
    })
      .then((session) => {
        if (cancelled) {
          session.close()
          return
        }
        retriesRef.current = 0
        sessionRef.current = session
      })
      .catch((err) => {
        if (cancelled) return
        // Código já em uso por outra sala: sorteia outro e tenta de novo.
        if (err instanceof RoomCodeTakenError && retriesRef.current < 8) {
          retriesRef.current += 1
          const next = generateRoomCode()
          sessionStorage.setItem(CODE_KEY, next)
          setCode(next)
        } else {
          setStatus('error')
        }
      })

    return () => {
      cancelled = true
      sessionRef.current?.close()
      sessionRef.current = null
    }
  }, [code, handleAction, syncPlayers])

  // Ludo: confetes quando um peão chega ao fim.
  useEffect(() => {
    if (!game || game.game !== 'ludo') {
      ludoHomeCountRef.current = 0
      return
    }
    const homeCount = game.playerIds.reduce(
      (sum, id) =>
        sum + game.pawns[id].filter((progress) => progress >= HOME_PROGRESS).length,
      0,
    )
    if (homeCount > ludoHomeCountRef.current) {
      setConfettiBurst((burst) => burst + 1)
      const timer = window.setTimeout(() => setConfettiBurst(0), 3000)
      ludoHomeCountRef.current = homeCount
      return () => window.clearTimeout(timer)
    }
    ludoHomeCountRef.current = homeCount
  }, [game])

  // Ludo: sem jogada válida, o dado fica 2s na tela e a vez passa.
  useEffect(() => {
    if (!game || game.game !== 'ludo' || !game.autoPassAt) return
    const playerId = game.currentPlayerId
    const delay = Math.max(0, game.autoPassAt - Date.now())
    const timer = window.setTimeout(() => {
      const current = gameRef.current
      if (
        !current ||
        current.game !== 'ludo' ||
        !current.autoPassAt ||
        current.currentPlayerId !== playerId
      ) {
        return
      }
      const next = applyLudoPass(current, playerId, playersRef.current)
      if (next) updateGame(next)
    }, delay)
    return () => window.clearTimeout(timer)
  }, [game, updateGame])

  // Quem sou eu?: arte grande do resultado (SIM/NÃO/TALVEZ, ACERTOU/ERROU).
  useEffect(() => {
    if (!game || game.game !== 'quem' || !game.lastResult) return
    if (quemArtShownRef.current === game.lastResult.seq) return
    quemArtShownRef.current = game.lastResult.seq
    setQuemArtSeq(game.lastResult.seq)
    const timer = window.setTimeout(() => setQuemArtSeq(0), 3000)
    return () => window.clearTimeout(timer)
  }, [game])

  // Uno: arte grande pulsando quando alguém marca UNO.
  useEffect(() => {
    if (!game || game.game !== 'uno' || !game.unoCallArt) return
    if (unoArtShownRef.current === game.unoCallArt.seq) return
    unoArtShownRef.current = game.unoCallArt.seq
    setUnoArtSeq(game.unoCallArt.seq)
  }, [game])

  useEffect(() => {
    if (!unoArtSeq) return
    const timer = window.setTimeout(() => setUnoArtSeq(0), 2800)
    return () => window.clearTimeout(timer)
  }, [unoArtSeq])

  // Mega Senha: cronômetro do turno encerra e troca a dupla.
  useEffect(() => {
    if (!game || game.game !== 'senha' || game.phase !== 'playing') return
    const remaining = game.endsAt - Date.now()
    const timer = window.setTimeout(
      () => {
        const current = gameRef.current
        if (!current || current.game !== 'senha') return
        const next = applySenhaEndTurn(current, playersRef.current, true)
        if (next) updateGame(next)
      },
      Math.max(0, remaining),
    )
    return () => window.clearTimeout(timer)
  }, [game, updateGame])

  // Tabu: cronômetro do turno e arte/som de ACERTOU/TABU.
  const [tabuArtSeq, setTabuArtSeq] = useState(0)
  useEffect(() => {
    if (!game || game.game !== 'tabu' || game.phase !== 'playing') return
    const timer = window.setTimeout(
      () => {
        const current = gameRef.current
        if (!current || current.game !== 'tabu') return
        const next = applyTabuEndTurn(current, playersRef.current, true)
        if (next) updateGame(next)
      },
      Math.max(0, game.endsAt - Date.now()),
    )
    return () => window.clearTimeout(timer)
  }, [game, updateGame])

  useEffect(() => {
    if (!game || game.game !== 'tabu' || !game.lastResult) return
    if (tabuArtShownRef.current === game.lastResult.seq) return
    tabuArtShownRef.current = game.lastResult.seq
    setTabuArtSeq(game.lastResult.seq)
    try {
      const ctx = new window.AudioContext()
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.connect(gain)
      gain.connect(ctx.destination)
      if (game.lastResult.kind === 'tabu') {
        osc.type = 'square'
        osc.frequency.value = 160
      } else {
        osc.type = 'sine'
        osc.frequency.value = 880
      }
      gain.gain.value = 0.12
      osc.start()
      osc.stop(ctx.currentTime + 0.35)
    } catch {
      // Sem som se o navegador bloquear o áudio.
    }
    const timer = window.setTimeout(() => setTabuArtSeq(0), 2200)
    return () => window.clearTimeout(timer)
  }, [game])

  // Perfil: próxima dica automática a cada 10s.
  useEffect(() => {
    if (!game || game.game !== 'perfil' || game.phase !== 'playing') return
    const timer = window.setTimeout(
      () => {
        const current = gameRef.current
        if (!current || current.game !== 'perfil') return
        const next = applyPerfilNextHint(current, playersRef.current)
        if (next) updateGame(next)
      },
      Math.max(0, game.endsAt - Date.now()),
    )
    return () => window.clearTimeout(timer)
  }, [game, updateGame])

  // Memória: cartas que não formaram par viram de volta após 1,5s.
  useEffect(() => {
    if (!game || game.game !== 'memoria') return
    if (game.phase !== 'playing' || game.flipped.length !== 2) return
    const [a, b] = game.flipped
    if (game.cards[a].emoji === game.cards[b].emoji) return
    const timer = window.setTimeout(() => {
      const current = gameRef.current
      if (!current || current.game !== 'memoria') return
      const next = resolveMismatch(current, playersRef.current)
      if (next) updateGame(next)
    }, MISMATCH_REVEAL_MS)
    return () => window.clearTimeout(timer)
  }, [game, updateGame])

  const changeRoomState = (state: RoomState) => {
    setRoomState(state)
    sessionRef.current?.setRoomState(state)
  }

  const startGame = () => {
    if (selectedGame === 'serpentes') {
      const match = createSerpentesMatch({
        round: 1,
        players: playersRef.current,
        scores: {},
      })
      if (!match) return
      changeRoomState('started')
      updateGame(match)
      return
    }
    if (selectedGame === 'perfil') {
      const match = createPerfilRound({
        round: 1,
        players: playersRef.current,
        scores: {},
      })
      if (!match) return
      changeRoomState('started')
      updateGame(match)
      return
    }
    if (selectedGame === 'tabu') {
      const match = createTabuMatch({
        round: 1,
        players: playersRef.current,
        scores: {},
      })
      if (!match) return
      changeRoomState('started')
      updateGame(match)
      return
    }
    if (selectedGame === 'senha') {
      const match = createSenhaMatch({
        round: 1,
        players: playersRef.current,
        scores: {},
      })
      if (!match) return
      changeRoomState('started')
      updateGame(match)
      return
    }
    if (selectedGame === 'uno') {
      const match = createUnoMatch({
        round: 1,
        players: playersRef.current,
        scores: {},
        starterId: playersRef.current[0]?.id ?? null,
      })
      if (!match) return
      changeRoomState('started')
      updateGame(match)
      return
    }
    if (selectedGame === 'quem') {
      const match = createQuemMatch({
        round: 1,
        players: playersRef.current,
        scores: {},
        starterId: playersRef.current[0]?.id ?? null,
      })
      if (!match) return
      changeRoomState('started')
      updateGame(match)
      return
    }
    if (selectedGame === 'ludo') {
      const match = createLudoMatch({
        round: 1,
        players: playersRef.current,
        scores: {},
        starterId: playersRef.current[0]?.id ?? null,
      })
      if (!match) return
      changeRoomState('started')
      updateGame(match)
      return
    }
    if (selectedGame === 'batalha') {
      const match = createBattleshipMatch({
        round: 1,
        players: playersRef.current,
        scores: {},
        starterId: playersRef.current[0]?.id ?? null,
      })
      if (!match) return
      changeRoomState('started')
      updateGame(match)
      return
    }
    if (selectedGame === 'memoria') {
      changeRoomState('started')
      updateGame(
        createMemoryMatch({
          round: 1,
          players: playersRef.current,
          scores: {},
          starterId: playersRef.current[0]?.id ?? null,
        }),
      )
      return
    }
    if (selectedGame === 'velha') {
      const match = createMatch({
        round: 1,
        players: playersRef.current,
        scores: {},
        starterId: playersRef.current[0]?.id ?? null,
      })
      if (!match) return
      changeRoomState('started')
      updateGame(match)
      return
    }
    changeRoomState('started')
    updateGame(
      createRound({
        round: 1,
        players: playersRef.current,
        scores: {},
        currentPlayerId: playersRef.current[0]?.id ?? null,
      }),
    )
  }

  const nextRound = () => {
    const current = gameRef.current
    if (!current) return
    if (current.game === 'velha') {
      // Rotação: vencedor fica, próximo espectador entra como desafiante
      // (e começa jogando). Com só 2 jogadores é revanche, alternando
      // quem começa.
      const queue = nextQueue(current, playersRef.current)
      const starterId =
        playersRef.current.length > 2
          ? (queue[1] ?? null)
          : current.starterId === current.marks.X
            ? current.marks.O
            : current.marks.X
      const match = createMatch({
        round: current.round + 1,
        players: playersRef.current,
        scores: current.scores,
        starterId,
        queue,
      })
      if (match) updateGame(match)
      return
    }
    if (current.game === 'serpentes') {
      const matchPlayers = current.playerIds
        .map((id) => playersRef.current.find((pl) => pl.id === id))
        .filter((pl): pl is Player => Boolean(pl))
      const starterIndex = current.playerIds.indexOf(current.starterId)
      const match = createSerpentesMatch({
        round: current.round + 1,
        players: matchPlayers,
        scores: current.scores,
        starterId:
          current.playerIds[(starterIndex + 1) % current.playerIds.length],
      })
      if (match) updateGame(match)
      return
    }
    if (current.game === 'perfil') {
      const matchPlayers = current.playerIds
        .map((id) => playersRef.current.find((pl) => pl.id === id))
        .filter((pl): pl is Player => Boolean(pl))
      const match = createPerfilRound({
        round: current.phase === 'finished' ? 1 : current.round + 1,
        players: matchPlayers,
        scores: current.phase === 'finished' ? {} : current.scores,
        usedAnswers: current.phase === 'finished' ? [] : current.usedAnswers,
      })
      if (match) updateGame(match)
      return
    }
    if (current.game === 'tabu') {
      const matchPlayers = current.playerIds
        .map((id) => playersRef.current.find((pl) => pl.id === id))
        .filter((pl): pl is Player => Boolean(pl))
      const match = createTabuMatch({
        round: current.round + 1,
        players: matchPlayers,
        scores: current.scores,
      })
      if (match) updateGame(match)
      return
    }
    if (current.game === 'senha') {
      const matchPlayers = current.playerIds
        .map((id) => playersRef.current.find((pl) => pl.id === id))
        .filter((pl): pl is Player => Boolean(pl))
      const match = createSenhaMatch({
        round: current.round + 1,
        players: matchPlayers,
        scores: current.scores,
      })
      if (match) updateGame(match)
      return
    }
    if (current.game === 'uno') {
      const matchPlayers = current.playerIds
        .map((id) => playersRef.current.find((pl) => pl.id === id))
        .filter((pl): pl is Player => Boolean(pl))
      const starterIndex = current.playerIds.indexOf(current.starterId)
      const match = createUnoMatch({
        round: current.round + 1,
        players: matchPlayers,
        scores: current.scores,
        starterId:
          current.playerIds[(starterIndex + 1) % current.playerIds.length],
      })
      if (match) updateGame(match)
      return
    }
    if (current.game === 'quem') {
      const matchPlayers = current.playerIds
        .map((id) => playersRef.current.find((pl) => pl.id === id))
        .filter((pl): pl is Player => Boolean(pl))
      const starterIndex = current.playerIds.indexOf(current.starterId)
      const match = createQuemMatch({
        round: current.round + 1,
        players: matchPlayers,
        scores: current.scores,
        starterId:
          current.playerIds[(starterIndex + 1) % current.playerIds.length],
        usedWords: current.usedWords,
      })
      if (match) updateGame(match)
      return
    }
    if (current.game === 'ludo') {
      const matchPlayers = current.playerIds
        .map((id) => playersRef.current.find((pl) => pl.id === id))
        .filter((pl): pl is Player => Boolean(pl))
      const starterIndex = current.playerIds.indexOf(current.starterId)
      const match = createLudoMatch({
        round: current.round + 1,
        players: matchPlayers,
        scores: current.scores,
        starterId:
          current.playerIds[(starterIndex + 1) % current.playerIds.length],
      })
      if (match) updateGame(match)
      return
    }
    if (current.game === 'batalha') {
      const duelists = current.duelists
        .map((id) => playersRef.current.find((pl) => pl.id === id))
        .filter((pl): pl is Player => Boolean(pl))
      const match = createBattleshipMatch({
        round: current.round + 1,
        players: duelists,
        scores: current.scores,
        starterId:
          current.starterId === current.duelists[0]
            ? current.duelists[1]
            : current.duelists[0],
      })
      if (match) updateGame(match)
      return
    }
    if (current.game === 'memoria') {
      updateGame(
        createMemoryMatch({
          round: current.round + 1,
          players: playersRef.current,
          scores: current.scores,
          starterId: nextPlayerId(playersRef.current, current.currentPlayerId),
        }),
      )
      return
    }
    updateGame(
      createRound({
        round: current.round + 1,
        players: playersRef.current,
        scores: current.scores,
        // A próxima rodada começa com o jogador seguinte ao da vez atual.
        currentPlayerId: nextPlayerId(playersRef.current, current.currentPlayerId),
        previousUsedWords: current.usedWords,
      }),
    )
  }

  const endQuemRound = () => {
    const current = gameRef.current
    if (!current || current.game !== 'quem') return
    const next = applyEndRound(current)
    if (next) updateGame(next)
  }

  const backToLobby = () => {
    updateGame(null)
    changeRoomState('lobby')
  }

  const newRoom = () => {
    const next = generateRoomCode()
    sessionStorage.setItem(CODE_KEY, next)
    setCode(next)
  }

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(joinUrl(code))
      setCopied(true)
      window.setTimeout(() => setCopied(false), 2000)
    } catch {
      /* clipboard indisponível: o código na tela resolve */
    }
  }

  return (
    <main className="tv">
      <header className="tv-header">
        <h1 className="logo">🎉 Party Game</h1>
        <div className={`status-pill status-${status}`}>
          <span className="status-dot" />
          {STATUS_LABEL[status]}
        </div>
      </header>

      {roomState === 'lobby' ? (
        <section className="tv-lobby">
          <div className="tv-join-card">
            <p className="tv-join-hint">Escaneie com o celular para entrar</p>
            <div className="qr-box">
              <QRCodeSVG value={joinUrl(code)} size={280} marginSize={2} />
            </div>
            <p className="tv-code-label">ou digite o código da sala</p>
            <p className="tv-code" aria-label={`Código da sala: ${code.split('').join(' ')}`}>
              {code.split('').map((letter, i) => (
                <span key={i} className="tv-code-letter">
                  {letter}
                </span>
              ))}
            </p>
            <button className="btn btn-ghost" onClick={copyLink}>
              {copied ? '✓ Link copiado!' : 'Copiar link de entrada'}
            </button>
          </div>

          <div className="tv-players">
            <h2>
              Jogadores{' '}
              <span className="player-count">{players.length}</span>
            </h2>
            {players.length === 0 ? (
              <div className="empty-players">
                <p className="empty-emoji">📱</p>
                <p>Aguardando jogadores…</p>
                <p className="muted">Quem escanear o QR Code aparece aqui na hora.</p>
              </div>
            ) : (
              <ul className="player-grid">
                {players.map((player) => (
                  <li
                    key={player.id}
                    className="player-chip"
                    style={{ '--player-color': player.color } as React.CSSProperties}
                  >
                    <span className="player-avatar">{player.avatar}</span>
                    <span className="player-name">{player.name}</span>
                  </li>
                ))}
              </ul>
            )}

            <div className="game-carousel">
              <button
                type="button"
                className="carousel-arrow"
                aria-label="Jogos anteriores"
                onClick={() =>
                  menuRef.current?.scrollBy({ left: -360, behavior: 'smooth' })
                }
              >
                ‹
              </button>
              <div
                className="game-menu"
                role="radiogroup"
                aria-label="Escolha o jogo"
                ref={menuRef}
              >
              {GAME_MENU.map((option) => (
                <button
                  key={option.id}
                  type="button"
                  role="radio"
                  aria-checked={selectedGame === option.id}
                  className={`game-card ${selectedGame === option.id ? 'game-card-selected' : ''}`}
                  onClick={() => setSelectedGame(option.id)}
                >
                  <span className="game-card-emoji">{option.emoji}</span>
                  <strong>{option.name}</strong>
                  <span className="muted">{option.description}</span>
                  {selectedGame === option.id && (
                    <span className="game-card-check">✓ selecionado</span>
                  )}
                </button>
              ))}
              </div>
              <button
                type="button"
                className="carousel-arrow"
                aria-label="Próximos jogos"
                onClick={() =>
                  menuRef.current?.scrollBy({ left: 360, behavior: 'smooth' })
                }
              >
                ›
              </button>
            </div>
            <p className="muted center">◀ role para ver os {GAME_MENU.length} jogos ▶</p>

            {(() => {
              const option = GAME_MENU.find((g) => g.id === selectedGame)!
              const missing = option.minPlayers - players.length
              return (
                <>
                  <button
                    className="btn btn-start"
                    disabled={missing > 0 || status !== 'online'}
                    onClick={startGame}
                  >
                    ▶ Iniciar {option.name}
                  </button>
                  {missing > 0 && (
                    <p className="muted center">
                      {players.length === 0
                        ? 'O botão libera quando o primeiro jogador entrar.'
                        : `O ${option.name} precisa de ${option.minPlayers} jogadores — falta ${missing}.`}
                    </p>
                  )}
                  {selectedGame === 'uno' && players.length > 6 && (
                <p className="muted">
                  👀 Os 6 primeiros jogam; os demais assistem pelo celular.
                </p>
              )}
              {selectedGame === 'senha' && players.length > 4 && (
                <p className="muted">
                  👀 Os 4 primeiros formam as duplas; os demais assistem pelo celular.
                </p>
              )}
              {selectedGame === 'tabu' && players.length > 4 && (
                <p className="muted">
                  👀 Os 4 primeiros formam as equipes; os demais assistem pelo celular.
                </p>
              )}
              {selectedGame === 'serpentes' && players.length > 6 && (
                <p className="muted">
                  👀 Os 6 primeiros jogam; os demais assistem pelo celular.
                </p>
              )}
              {selectedGame === 'ludo' && players.length > 4 && (
                    <p className="muted center">
                      Os 4 primeiros jogam; os demais assistem.
                    </p>
                  )}
                  {(selectedGame === 'velha' || selectedGame === 'batalha') && players.length > 2 && (
                    <p className="muted center">
                      {selectedGame === 'velha'
                        ? 'Os dois primeiros jogam (X e O); os demais assistem e rotacionam.'
                        : 'Os dois primeiros duelam; os demais assistem.'}
                    </p>
                  )}
                </>
              )
            })()}
          </div>
        </section>
      ) : (
        <section className="tv-game">
          {game ? (
            <>
              <div className={`tv-game-main ${game.game === 'velha' ? 'tv-game-main-velha' : 'tv-game-main-forca'}`}>
                {game.game === 'velha' ? (
                  <div className="tv-game-center">
                    <p className="game-category">
                      ❌⭕ Jogo da Velha · Partida {game.round}
                    </p>
                    <p className="ttt-duel ttt-duel-tv">
                      {(() => {
                        const x = players.find((pl) => pl.id === game.marks.X)
                        const o = players.find((pl) => pl.id === game.marks.O)
                        return (
                          <>
                            <span className="ttt-x-text">X</span> {x?.avatar} {x?.name ?? '—'}
                            {'  ×  '}
                            <span className="ttt-o-text">O</span> {o?.avatar} {o?.name ?? '—'}
                          </>
                        )
                      })()}
                    </p>
                    <TicTacToeBoard
                      board={game.board}
                      winningLine={game.winningLine}
                      large
                    />
                    <p className="game-message">{game.lastMessage}</p>
                    {game.queue.length > 2 && (
                      <p className="muted center">
                        👀 Assistindo:{' '}
                        {game.queue
                          .slice(2)
                          .map((id) => players.find((pl) => pl.id === id))
                          .filter(Boolean)
                          .map((pl, i) =>
                            i === 0
                              ? `${pl!.avatar} ${pl!.name} (próximo a entrar)`
                              : `${pl!.avatar} ${pl!.name}`,
                          )
                          .join(' · ')}
                      </p>
                    )}
                    {game.phase === 'playing' ? (
                      <p className="turn-banner">
                        {(() => {
                          const current = players.find(
                            (pl) => pl.id === game.currentPlayerId,
                          )
                          return current
                            ? `${current.avatar} Vez de ${current.name} (${game.marks.X === current.id ? 'X' : 'O'})`
                            : 'Aguardando jogador reconectar…'
                        })()}
                      </p>
                    ) : (
                      <div className="btn-row">
                        <button className="btn btn-start" onClick={nextRound}>
                          {players.length > 2
                            ? 'Próxima partida →'
                            : 'Revanche →'}
                        </button>
                      </div>
                    )}
                  </div>
                ) : game.game === 'uno' ? (
                  <div className="tv-game-center">
                    {game.unoCallArt && unoArtSeq === game.unoCallArt.seq && (
                      <div className="uno-art" role="status">
                        <span className="uno-art-watermark" aria-hidden="true">
                          UNO
                        </span>
                        <span className="uno-art-title">UNO!</span>
                        <span className="uno-art-phrase">
                          📣{' '}
                          {(() => {
                            const caller = players.find(
                              (pl) => pl.id === game.unoCallArt?.playerId,
                            )
                            return `${caller?.avatar ?? ''} ${caller?.name ?? 'Jogador'} marcou UNO!`
                          })()}
                        </span>
                      </div>
                    )}
                    <p className="game-category">🃏 Uno · Rodada {game.round}</p>
                    {game.phase === 'playing' ? (
                      <p className="turn-banner">
                        {(() => {
                          const current = players.find(
                            (pl) => pl.id === game.currentPlayerId,
                          )
                          return current
                            ? `${current.avatar} Vez de ${current.name}`
                            : 'Aguardando jogador reconectar…'
                        })()}
                      </p>
                    ) : (
                      <p className="turn-banner">🏆 Pódio da rodada</p>
                    )}

                    <div className="uno-table">
                      <div className="uno-table-main">
                        <div className="uno-pile">
                          <div className="uno-deck-back">
                            <span>UNO</span>
                          </div>
                          <span className="muted">
                            Comprar · {game.deck.length} cartas
                          </span>
                        </div>
                        <div className="uno-pile">
                          <UnoCard
                            card={game.discard[game.discard.length - 1]}
                            size="large"
                          />
                          <span className="muted">Descarte</span>
                        </div>
                        <div className="uno-table-info">
                          <span
                            className={`uno-active-chip uno-active-${game.activeColor}`}
                          >
                            Cor ativa: {unoColorName(game.activeColor)}
                          </span>
                          <span className="uno-direction">
                            {game.direction === 1
                              ? '↻ Sentido horário'
                              : '↺ Sentido anti-horário'}
                          </span>
                          {game.pendingDraw > 0 && (
                            <span className="uno-pending-chip">
                              ⚠️ Acumulado: comprar {game.pendingDraw}
                            </span>
                          )}
                        </div>
                      </div>

                      <aside
                        className="uno-circle-panel"
                        aria-label="Ordem dos jogadores no sentido do jogo"
                      >
                        <div className="uno-circle">
                          <svg
                            className="uno-circle-arrows"
                            viewBox="0 0 320 320"
                            aria-hidden="true"
                          >
                            {game.playerIds.map((id, index) => {
                              const n = game.playerIds.length
                              const segment = (2 * Math.PI) / n
                              const margin = Math.min(
                                0.5,
                                segment * 0.24,
                              )
                              const a0 =
                                index * segment - Math.PI / 2
                              const dir = game.direction
                              const start = a0 + dir * margin
                              const end =
                                a0 + dir * (segment - margin)
                              const r = 146
                              const sx = 160 + Math.cos(start) * r
                              const sy = 160 + Math.sin(start) * r
                              const ex = 160 + Math.cos(end) * r
                              const ey = 160 + Math.sin(end) * r
                              const tx = -Math.sin(end) * dir
                              const ty = Math.cos(end) * dir
                              const px = -ty
                              const py = tx
                              const tip = `${ex + tx * 26},${ey + ty * 26}`
                              const b1 = `${ex + px * 15},${ey + py * 15}`
                              const b2 = `${ex - px * 15},${ey - py * 15}`
                              return (
                                <g key={`arrow-${id}`}>
                                  <path
                                    d={`M ${sx} ${sy} A ${r} ${r} 0 0 ${dir === 1 ? 1 : 0} ${ex} ${ey}`}
                                    className="uno-circle-arc"
                                  />
                                  <polygon
                                    points={`${tip} ${b1} ${b2}`}
                                    className="uno-circle-arrowhead"
                                  />
                                </g>
                              )
                            })}
                          </svg>
                          <div className="uno-circle-center">
                            <span className="uno-circle-arrow">
                              {game.direction === 1 ? '↻' : '↺'}
                            </span>
                            <span className="muted">
                              {game.direction === 1
                                ? 'horário'
                                : 'anti-horário'}
                            </span>
                          </div>
                          {game.playerIds.map((id, index) => {
                            const player = players.find((pl) => pl.id === id)
                            const count = game.hands[id]?.length ?? 0
                            const isTurn =
                              game.phase === 'playing' &&
                              game.currentPlayerId === id
                            const angle =
                              (index / game.playerIds.length) * 2 * Math.PI -
                              Math.PI / 2
                            const x = 50 + Math.cos(angle) * 38
                            const y = 50 + Math.sin(angle) * 38
                            return (
                              <div
                                key={id}
                                className={`uno-circle-seat ${isTurn ? 'uno-circle-seat-turn' : ''}`}
                                style={
                                  {
                                    left: `${x}%`,
                                    top: `${y}%`,
                                    '--player-color': player?.color,
                                  } as React.CSSProperties
                                }
                              >
                                <span className="uno-circle-name">
                                  {player?.avatar} {player?.name ?? '—'}
                                  {isTurn ? ' 🎯' : ''}
                                  {game.winnerId === id ? ' 🏆' : ''}
                                </span>
                                <strong>
                                  🃏 {count}
                                  {count === 1
                                    ? game.unoCalledIds.includes(id)
                                      ? ' 📣 UNO!'
                                      : ' ⚠️'
                                    : ''}
                                </strong>
                                <span className="muted">
                                  {game.scores[id] ?? 0} pts
                                </span>
                              </div>
                            )
                          })}
                        </div>

                      </aside>
                    </div>

                    <p className="game-message">{game.lastMessage}</p>
                    {game.phase === 'round-over' && (
                      <div className="btn-row">
                        <button className="btn btn-start" onClick={nextRound}>
                          Nova rodada →
                        </button>
                      </div>
                    )}
                  </div>
                ) : game.game === 'serpentes' ? (
                  <div className="tv-game-center">
                    <p className="game-category">
                      🐍 Escadas e Serpentes · Partida {game.round}
                    </p>
                    {game.phase === 'playing' ? (
                      <p className="turn-banner">
                        {(() => {
                          const current = players.find(
                            (pl) => pl.id === game.currentPlayerId,
                          )
                          return `🎲 Vez de ${current?.avatar ?? ''} ${current?.name ?? ''} (casa ${game.positions[game.currentPlayerId]})`
                        })()}
                      </p>
                    ) : (
                      <p className="turn-banner">
                        🏆{' '}
                        {players.find((pl) => pl.id === game.winnerId)?.name}{' '}
                        venceu!
                      </p>
                    )}

                    {game.lastEvent && (
                      <p
                        key={game.lastEvent.seq}
                        className={`serpentes-event serpentes-event-${game.lastEvent.kind}`}
                        role="status"
                      >
                        {game.lastEvent.text}
                      </p>
                    )}

                    <div className="serpentes-layout">
                      <SerpentesBoard
                        players={players.filter((pl) =>
                          game.playerIds.includes(pl.id),
                        )}
                        positions={game.positions}
                        currentPlayerId={game.currentPlayerId}
                      />
                      <div className="serpentes-side">
                        <Dice
                          value={game.lastDice}
                          rollCount={game.rollSeq}
                          size={92}
                        />
                        <div className="perfil-ranking serpentes-ranking">
                          {[...game.playerIds]
                            .sort(
                              (a, b) =>
                                (game.positions[b] ?? 0) -
                                (game.positions[a] ?? 0),
                            )
                            .map((id, index) => {
                              const player = players.find((pl) => pl.id === id)
                              return (
                                <span
                                  key={id}
                                  className={`senha-history-item ${
                                    id === game.currentPlayerId &&
                                    game.phase === 'playing'
                                      ? 'senha-history-correct'
                                      : ''
                                  }`}
                                >
                                  {index + 1}º {player?.avatar} {player?.name}{' '}
                                  — casa {game.positions[id]}
                                  {game.winnerId === id ? ' 🏆' : ''}
                                </span>
                              )
                            })}
                        </div>
                      </div>
                    </div>

                    <p className="game-message">{game.lastMessage}</p>
                    {game.phase === 'round-over' && (
                      <div className="btn-row">
                        <button className="btn btn-start" onClick={nextRound}>
                          Nova partida →
                        </button>
                      </div>
                    )}
                  </div>
                ) : game.game === 'perfil' ? (
                  <div className="tv-game-center">
                    <p className="game-category">
                      🃏 Perfil / Dicas em Cascata · Rodada {game.round}/
                      {PERFIL_TOTAL_ROUNDS} · {game.card.categoryEmoji}{' '}
                      {game.card.category}
                    </p>
                    {game.phase === 'playing' && (
                      <div className="senha-tv-info">
                        <Countdown endsAt={game.endsAt} />
                        <span>
                          💡 {game.hintsRevealed}/5 dicas · vale{' '}
                          {6 - game.hintsRevealed} ponto(s)
                        </span>
                        <button
                          type="button"
                          className="btn btn-ghost"
                          onClick={() => {
                            const next = applyPerfilNextHint(game, players)
                            if (next) updateGame(next)
                          }}
                        >
                          Próxima Dica ⏭️
                        </button>
                      </div>
                    )}

                    <ol className="perfil-hints">
                      {game.card.hints
                        .slice(0, game.hintsRevealed)
                        .map((hint, index) => (
                          <li key={index} className="perfil-hint">
                            <strong>Dica {index + 1}</strong> ({5 - index} pts)
                            — {hint}
                          </li>
                        ))}
                    </ol>

                    {game.phase === 'validating' && game.pendingGuess && (
                      <div className="perfil-validate">
                        <p className="phone-big">
                          🤔{' '}
                          {players.find(
                            (pl) => pl.id === game.pendingGuess?.playerId,
                          )?.name ?? 'Jogador'}{' '}
                          chutou: “{game.pendingGuess.text}”
                        </p>
                        <div className="btn-row">
                          <button
                            type="button"
                            className="btn btn-start btn-big"
                            onClick={() => {
                              const next = applyPerfilValidate(game, true, players)
                              if (next) updateGame(next)
                            }}
                          >
                            ✅ Aceitar Chute
                          </button>
                          <button
                            type="button"
                            className="btn tabu-buzz"
                            onClick={() => {
                              const next = applyPerfilValidate(game, false, players)
                              if (next) updateGame(next)
                            }}
                          >
                            ❌ Rejeitar (Bloqueia jogador)
                          </button>
                        </div>
                      </div>
                    )}

                    {(game.phase === 'round-over' ||
                      game.phase === 'finished') && (
                      <p className="turn-banner">
                        🎉 Era: {game.card.answer}!
                        {game.roundWinnerId
                          ? ` ${players.find((pl) => pl.id === game.roundWinnerId)?.name ?? ''} levou +${game.roundPoints}.`
                          : ' Ninguém pontuou.'}
                      </p>
                    )}

                    <div className="perfil-ranking">
                      {[...game.playerIds]
                        .sort(
                          (a, b) =>
                            (game.scores[b] ?? 0) - (game.scores[a] ?? 0),
                        )
                        .map((id, index) => {
                          const player = players.find((pl) => pl.id === id)
                          return (
                            <span
                              key={id}
                              className={`senha-history-item ${
                                game.blockedIds.includes(id)
                                  ? 'senha-history-skipped'
                                  : ''
                              }`}
                            >
                              {index + 1}º {player?.avatar} {player?.name} —{' '}
                              {game.scores[id] ?? 0} pts
                              {game.blockedIds.includes(id) ? ' 🚫' : ''}
                              {game.winnerId === id ? ' 🏆' : ''}
                            </span>
                          )
                        })}
                    </div>

                    <p className="game-message">{game.lastMessage}</p>
                    {(game.phase === 'round-over' ||
                      game.phase === 'finished') && (
                      <div className="btn-row">
                        <button className="btn btn-start" onClick={nextRound}>
                          {game.phase === 'finished'
                            ? 'Nova partida →'
                            : 'Próxima rodada →'}
                        </button>
                      </div>
                    )}
                  </div>
                ) : game.game === 'tabu' ? (
                  <div className="tv-game-center">
                    {game.lastResult && tabuArtSeq === game.lastResult.seq && (
                      <div
                        className={`quem-art ${
                          game.lastResult.kind === 'correct'
                            ? 'quem-art-sim'
                            : 'quem-art-nao'
                        }`}
                        role="status"
                      >
                        <span className="quem-art-watermark" aria-hidden="true">
                          {game.lastResult.kind === 'correct' ? '✓' : '✗'}
                        </span>
                        <span className="quem-art-title">
                          {game.lastResult.kind === 'correct'
                            ? 'ACERTOU! +1'
                            : 'TABU! 🚨'}
                        </span>
                        <span className="quem-art-phrase">
                          {game.lastResult.kind === 'correct'
                            ? `Era "${game.lastResult.word}" — ponto da Equipe ${game.lastResult.team}!`
                            : `${game.lastResult.playerName} buzinou! Era "${game.lastResult.word}" — Equipe ${game.lastResult.team} perde 1 ponto.`}
                        </span>
                      </div>
                    )}
                    <p className="game-category">
                      🚫 O Mestre / Tabu · Meta: {TABU_TARGET_POINTS} pontos
                    </p>
                    {game.phase === 'playing' ? (
                      <p className="turn-banner">
                        {(() => {
                          const mestre = players.find(
                            (pl) => pl.id === mestreIdOf(game),
                          )
                          return `🎤 Equipe ${game.activeTeam} jogando — Mestre: ${mestre?.avatar ?? ''} ${mestre?.name ?? ''}`
                        })()}
                      </p>
                    ) : (
                      <p className="turn-banner">
                        🏆 Equipe {game.winnerTeam} campeã do Tabu!
                      </p>
                    )}

                    <div className="senha-teams">
                      {(['A', 'B'] as const).map((team) => (
                        <div
                          key={team}
                          className={`senha-team ${
                            game.phase === 'playing' && game.activeTeam === team
                              ? 'senha-team-active'
                              : ''
                          } ${game.winnerTeam === team ? 'senha-team-winner' : ''}`}
                        >
                          <strong>
                            Equipe {team}
                            {game.winnerTeam === team ? ' 🏆' : ''}
                          </strong>
                          <span className="senha-team-score">
                            {game.teamScores[team]}
                          </span>
                          {game.teams[team].map((id) => {
                            const player = players.find((pl) => pl.id === id)
                            const isMestre =
                              game.phase === 'playing' && mestreIdOf(game) === id
                            return (
                              <span key={id}>
                                {player?.avatar} {player?.name ?? '—'}
                                {isMestre ? ' 🎤 Mestre' : ''}
                              </span>
                            )
                          })}
                        </div>
                      ))}
                    </div>

                    {game.phase === 'playing' && (
                      <div className="senha-tv-info">
                        <Countdown endsAt={game.endsAt} />
                        <span>
                          ✅ {game.turnCorrect} acerto(s) · 🚨 {game.turnTabus}{' '}
                          tabu(s) · ⏭️ {game.skipsLeft} pulo(s) no turno
                        </span>
                      </div>
                    )}

                    {game.history.length > 0 && (
                      <div className="senha-history" aria-label="Histórico">
                        {game.history.slice(-8).map((entry, index) => (
                          <span
                            key={`${entry.word}-${index}`}
                            className={`senha-history-item ${
                              entry.result === 'correct'
                                ? 'senha-history-correct'
                                : 'senha-history-skipped'
                            }`}
                          >
                            {entry.result === 'correct'
                              ? '✅'
                              : entry.result === 'tabu'
                                ? '🚨'
                                : entry.result === 'timeout'
                                  ? '⏰'
                                  : '⏭️'}{' '}
                            {entry.word} (Equipe {entry.team})
                          </span>
                        ))}
                      </div>
                    )}

                    <p className="game-message">{game.lastMessage}</p>
                    {game.phase === 'round-over' && (
                      <div className="btn-row">
                        <button className="btn btn-start" onClick={nextRound}>
                          Nova partida (sortear equipes) →
                        </button>
                      </div>
                    )}
                  </div>
                ) : game.game === 'senha' ? (
                  <div className="tv-game-center">
                    <p className="game-category">
                      🔐 Mega Senha · Meta: {SENHA_TARGET_POINTS} pontos
                    </p>
                    {game.phase === 'playing' ? (
                      <p className="turn-banner">
                        {(() => {
                          const dica = players.find(
                            (pl) => pl.id === dicaIdOf(game),
                          )
                          const guesser = players.find(
                            (pl) =>
                              pl.id ===
                              game.teams[game.activeTeam][
                                1 - game.dicaIndex[game.activeTeam]
                              ],
                          )
                          return `🎤 Dupla ${game.activeTeam} jogando: ${dica?.avatar ?? ''} ${dica?.name ?? ''} dá as dicas, ${guesser?.avatar ?? ''} ${guesser?.name ?? ''} adivinha`
                        })()}
                      </p>
                    ) : (
                      <p className="turn-banner">
                        🏆 Dupla {game.winnerTeam} campeã do Mega Senha!
                      </p>
                    )}

                    <div className="senha-teams">
                      {(['A', 'B'] as const).map((team) => (
                        <div
                          key={team}
                          className={`senha-team ${
                            game.phase === 'playing' && game.activeTeam === team
                              ? 'senha-team-active'
                              : ''
                          } ${game.winnerTeam === team ? 'senha-team-winner' : ''}`}
                        >
                          <strong>
                            Dupla {team}
                            {game.winnerTeam === team ? ' 🏆' : ''}
                          </strong>
                          <span className="senha-team-score">
                            {game.teamScores[team]}
                          </span>
                          {game.teams[team].map((id) => {
                            const player = players.find((pl) => pl.id === id)
                            const isDica =
                              game.phase === 'playing' &&
                              game.activeTeam === team &&
                              dicaIdOf(game) === id
                            return (
                              <span key={id}>
                                {player?.avatar} {player?.name ?? '—'}
                                {isDica ? ' 🎤 Dica' : ''}
                              </span>
                            )
                          })}
                        </div>
                      ))}
                    </div>

                    <div
                      className="senha-individual-ranking"
                      aria-label="Ranking individual"
                    >
                      <strong>🏅 Ranking individual</strong>
                      {[...game.playerIds]
                        .sort(
                          (a, b) =>
                            (game.individualScores[b] ?? 0) -
                            (game.individualScores[a] ?? 0),
                        )
                        .map((id, index) => {
                          const player = players.find((pl) => pl.id === id)
                          return (
                            <span key={id} className="senha-ranking-item">
                              {index + 1}º {player?.avatar}{' '}
                              {player?.name ?? '—'} ·{' '}
                              {game.individualScores[id] ?? 0} palavra(s)
                            </span>
                          )
                        })}
                    </div>

                    {game.phase === 'playing' && (
                      <div className="senha-tv-info">
                        <span className="quem-category-chip">
                          {game.categoryEmoji} Categoria: {game.category}
                        </span>
                        <Countdown endsAt={game.endsAt} />
                        <span>
                          ✅ {game.turnCorrect} no turno · ⏭️ {game.skipsLeft}{' '}
                          pulo(s)
                        </span>
                      </div>
                    )}

                    {game.history.length > 0 && (
                      <div className="senha-history" aria-label="Histórico">
                        {game.history.slice(-8).map((entry, index) => (
                          <span
                            key={`${entry.word}-${index}`}
                            className={`senha-history-item senha-history-${entry.result}`}
                          >
                            {entry.result === 'correct'
                              ? '✅'
                              : entry.result === 'timeout'
                                ? '⏰'
                                : '⏭️'}{' '}
                            {entry.word} (Dupla {entry.team})
                          </span>
                        ))}
                      </div>
                    )}

                    <p className="game-message">{game.lastMessage}</p>
                    {game.phase === 'round-over' && (
                      <div className="btn-row">
                        <button className="btn btn-start" onClick={nextRound}>
                          Nova partida (sortear duplas) →
                        </button>
                      </div>
                    )}
                  </div>
                ) : game.game === 'quem' ? (
                  <div className="tv-game-center">
                    {game.lastResult && quemArtSeq === game.lastResult.seq && (
                      <div
                        className={`quem-art quem-art-${
                          game.lastResult.kind === 'answer'
                            ? game.lastResult.answer
                            : game.lastResult.kind
                        }`}
                        role="status"
                      >
                        <span className="quem-art-watermark" aria-hidden="true">
                          {game.lastResult.kind === 'answer'
                            ? game.lastResult.answer === 'sim'
                              ? '✓'
                              : game.lastResult.answer === 'nao'
                                ? '✗'
                                : '?'
                            : game.lastResult.kind === 'guess-correct'
                              ? '✓'
                              : '✗'}
                        </span>
                        <span className="quem-art-title">
                          {game.lastResult.kind === 'answer'
                            ? game.lastResult.answer === 'sim'
                              ? 'SIM!'
                              : game.lastResult.answer === 'nao'
                                ? 'NÃO!'
                                : 'TALVEZ…'
                            : game.lastResult.kind === 'guess-correct'
                              ? 'ACERTOU!'
                              : 'ERROU!'}
                        </span>
                        <span className="quem-art-phrase">
                          {game.lastResult.kind === 'answer'
                            ? `A mesa respondeu para ${game.lastResult.playerName}`
                            : game.lastResult.kind === 'guess-correct'
                              ? `${game.lastResult.playerName} é ${game.lastResult.word}! 🎉`
                              : `${game.lastResult.playerName} não é ele(a)…`}
                        </span>
                        {game.lastResult.kind === 'guess-correct' && (
                          <Confetti key={game.lastResult.seq} />
                        )}
                      </div>
                    )}
                    <p className="game-category">
                      🤔 Quem sou eu? · Rodada {game.round}
                    </p>
                    {game.phase === 'guessing' ? (
                      <p className="turn-banner">
                        {(() => {
                          const guesser = players.find(
                            (pl) => pl.id === game.guesserId,
                          )
                          return `🎯 ${guesser?.avatar ?? ''} ${guesser?.name ?? ''} vai chutar! Mesa, votem no celular.`
                        })()}
                      </p>
                    ) : game.phase === 'playing' ? (
                      <p className="turn-banner">
                        {(() => {
                          const current = players.find(
                            (pl) => pl.id === game.currentPlayerId,
                          )
                          return current
                            ? `🎤 Vez de ${current.name} fazer uma pergunta`
                            : 'Aguardando jogador reconectar…'
                        })()}
                      </p>
                    ) : (
                      <p className="turn-banner">🎉 Revelação final!</p>
                    )}

                    <ul className="quem-tv-cards" aria-label="Jogadores">
                      {game.playerIds.map((id) => {
                        const player = players.find((pl) => pl.id === id)
                        const guessed = game.guessedIds.includes(id)
                        const revealed = guessed || game.phase === 'round-over'
                        const isTurn =
                          game.phase !== 'round-over' &&
                          game.currentPlayerId === id
                        return (
                          <li
                            key={id}
                            className={`quem-tv-card ${isTurn ? 'quem-tv-card-turn' : ''} ${
                              guessed ? 'quem-tv-card-guessed' : ''
                            }`}
                            style={
                              player
                                ? ({ '--player-color': player.color } as React.CSSProperties)
                                : undefined
                            }
                          >
                            <span className="quem-tv-avatar">{player?.avatar}</span>
                            <span className="quem-tv-name">
                              {player?.name ?? '—'}
                              {isTurn ? ' 🎤' : ''}
                            </span>
                            <strong className="quem-tv-word">
                              {revealed ? game.words[id] : '???'}
                              {guessed ? ' ✅' : ''}
                            </strong>
                            <span className="muted">
                              {game.scores[id] ?? 0} pt
                              {(game.scores[id] ?? 0) === 1 ? '' : 's'}
                            </span>
                          </li>
                        )
                      })}
                    </ul>

                    {game.phase === 'playing' && (
                      <div className="quem-votes" aria-label="Votos da mesa">
                        {(
                          [
                            ['sim', '✅ SIM'],
                            ['nao', '❌ NÃO'],
                            ['talvez', '🤷 TALVEZ'],
                          ] as const
                        ).map(([vote, label]) => {
                          const voters = Object.entries(game.votes)
                            .filter(([, value]) => value === vote)
                            .map(([id]) => players.find((pl) => pl.id === id))
                          return (
                            <div key={vote} className={`quem-vote-box quem-vote-${vote}`}>
                              <strong>
                                {label} · {voters.length}
                              </strong>
                              <span>
                                {voters.map((voter) => voter?.avatar).join(' ')}
                              </span>
                            </div>
                          )
                        })}
                      </div>
                    )}

                    {game.phase === 'guessing' && (
                      <div className="quem-votes" aria-label="Validação do chute">
                        <div className="quem-vote-box quem-vote-sim">
                          <strong>
                            ✅ Acertou ·{' '}
                            {Object.values(game.guessVotes).filter(Boolean).length}
                          </strong>
                        </div>
                        <div className="quem-vote-box quem-vote-nao">
                          <strong>
                            ❌ Errou ·{' '}
                            {Object.values(game.guessVotes).filter((v) => !v).length}
                          </strong>
                        </div>
                      </div>
                    )}

                    <p className="game-message">{game.lastMessage}</p>
                    {game.phase === 'round-over' ? (
                      <div className="btn-row">
                        <button className="btn btn-start" onClick={nextRound}>
                          Nova rodada →
                        </button>
                      </div>
                    ) : (
                      <div className="btn-row">
                        <button className="btn btn-ghost" onClick={endQuemRound}>
                          🏁 Encerrar Rodada
                        </button>
                      </div>
                    )}
                  </div>
                ) : game.game === 'ludo' ? (
                  <div className="tv-game-center">
                    <p className="game-category">🎲 Ludo · Partida {game.round}</p>
                    <div className="ludo-tv-wrap">
                      <LudoBoard game={game} players={players} />
                      {confettiBurst > 0 && <Confetti key={confettiBurst} />}
                      <div className="ludo-tv-dice">
                        <Dice value={game.dice} rollCount={game.rollCount} size={92} />
                      </div>
                    </div>
                    <ul className="ludo-standings" aria-label="Peões que já chegaram">
                      {game.playerIds.map((id, colorIndex) => {
                        const player = players.find((pl) => pl.id === id)
                        const home = game.pawns[id].filter(
                          (progress) => progress >= HOME_PROGRESS,
                        ).length
                        const isTurn =
                          game.phase === 'playing' && game.currentPlayerId === id
                        return (
                          <li
                            key={id}
                            className={`ludo-standing ${isTurn ? 'ludo-standing-turn' : ''}`}
                            style={
                              {
                                '--player-color': LUDO_COLORS[colorIndex].hex,
                              } as React.CSSProperties
                            }
                          >
                            <span
                              className="ludo-color-dot"
                              style={{ background: LUDO_COLORS[colorIndex].hex }}
                            />
                            {player?.avatar} {player?.name ?? '—'} · 🏁 {home}/4
                            {game.winnerId === id ? ' 👑' : ''}
                          </li>
                        )
                      })}
                    </ul>
                    <p className="game-message">{game.lastMessage}</p>
                    {game.phase === 'playing' ? (
                      <p className="turn-banner">
                        {(() => {
                          const current = players.find(
                            (pl) => pl.id === game.currentPlayerId,
                          )
                          const color =
                            LUDO_COLORS[game.playerIds.indexOf(game.currentPlayerId)]
                          return current
                            ? `${current.avatar} Vez de ${current.name} (${color?.name ?? ''})`
                            : 'Aguardando jogador reconectar…'
                        })()}
                      </p>
                    ) : (
                      <div className="btn-row">
                        <button className="btn btn-start" onClick={nextRound}>
                          Revanche →
                        </button>
                      </div>
                    )}
                  </div>
                ) : game.game === 'batalha' ? (
                  <div className="tv-game-center">
                    <p className="game-category">
                      ⚓ Batalha Naval · Partida {game.round}
                    </p>
                    <div className="battleship-tv-boards">
                      {game.duelists.map((id) => {
                        const player = players.find((pl) => pl.id === id)
                        const board = game.boards[id]
                        const remaining = board.ships.reduce(
                          (sum, ship) => sum + ship.size - ship.hits.length,
                          0,
                        )
                        const sunk = board.ships.filter(
                          (ship) => ship.hits.length === ship.size,
                        ).length
                        return (
                          <div
                            key={id}
                            className={`battleship-tv-side ${
                              game.phase === 'playing' && game.currentPlayerId === id
                                ? 'battleship-tv-turn'
                                : ''
                            }`}
                            style={
                              player
                                ? ({ '--player-color': player.color } as React.CSSProperties)
                                : undefined
                            }
                          >
                            <p className="battleship-tv-name">
                              {player?.avatar} {player?.name ?? '—'}
                              {game.winnerId === id ? ' 👑' : ''}
                            </p>
                            <BattleshipBoard
                              shots={board.incomingShots}
                              shipCells={
                                game.phase === 'round-over'
                                  ? board.ships.flatMap((ship) => ship.cells)
                                  : []
                              }
                              sunkCells={board.ships
                                .filter((ship) => ship.hits.length === ship.size)
                                .flatMap((ship) => ship.cells)}
                              lastShotCell={
                                game.lastShot && game.lastShot.playerId !== id
                                  ? game.lastShot.cell
                                  : null
                              }
                            />
                            <p className="muted center">
                              {game.phase === 'placing'
                                ? game.ready[id]
                                  ? '✅ Frota pronta!'
                                  : `🛠️ Posicionando navios… ${board.ships.length}/4`
                                : `🚢 ${remaining}/${TOTAL_PARTS} partes restantes${
                                    sunk > 0 ? ` · ${sunk} navio(s) afundado(s)` : ''
                                  }`}
                            </p>
                          </div>
                        )
                      })}
                    </div>
                    <p className="game-message">{game.lastMessage}</p>
                    {game.phase === 'placing' ? (
                      <p className="turn-banner">
                        🛠️ Posicionando as frotas nos celulares…
                      </p>
                    ) : game.phase === 'playing' ? (
                      <p className="turn-banner">
                        {(() => {
                          const current = players.find(
                            (pl) => pl.id === game.currentPlayerId,
                          )
                          return current
                            ? `${current.avatar} Vez de ${current.name} atirar`
                            : 'Aguardando jogador reconectar…'
                        })()}
                      </p>
                    ) : (
                      <div className="btn-row">
                        <button className="btn btn-start" onClick={nextRound}>
                          Revanche →
                        </button>
                      </div>
                    )}
                  </div>
                ) : game.game === 'memoria' ? (
                  <div className="tv-game-center">
                    <p className="game-category">
                      🃏 Jogo da Memória · Partida {game.round} ·{' '}
                      {game.cards.filter((c) => c.matchedBy).length / 2}/{game.cards.length / 2} pares
                    </p>
                    <div className="memory-tv-grid" aria-label="Cartas numeradas">
                      {game.cards.map((card, index) => {
                        const faceUp =
                          card.matchedBy !== null || game.flipped.includes(index)
                        const owner = players.find((pl) => pl.id === card.matchedBy)
                        return (
                          <div
                            key={index}
                            className={`memory-tv-card ${faceUp ? 'memory-card-up' : ''} ${
                              card.matchedBy ? 'memory-card-matched' : ''
                            }`}
                            style={
                              owner
                                ? ({ '--player-color': owner.color } as React.CSSProperties)
                                : undefined
                            }
                          >
                            <span className="memory-card-number">{index + 1}</span>
                            <span className="memory-tv-emoji">
                              {faceUp ? card.emoji : '?'}
                            </span>
                            {owner && (
                              <span className="memory-card-owner">{owner.avatar}</span>
                            )}
                          </div>
                        )
                      })}
                    </div>
                    <p className="game-message">{game.lastMessage}</p>
                    {game.phase === 'playing' ? (
                      <p className="turn-banner">
                        {(() => {
                          const current = players.find(
                            (pl) => pl.id === game.currentPlayerId,
                          )
                          return current
                            ? `${current.avatar} Vez de ${current.name} — pares: ${
                                game.pairsThisRound[current.id] ?? 0
                              }`
                            : 'Aguardando jogadores…'
                        })()}
                      </p>
                    ) : (
                      <div className="btn-row">
                        <button className="btn btn-start" onClick={nextRound}>
                          Nova partida →
                        </button>
                      </div>
                    )}
                  </div>
                ) : (
                  <>
                <div className="tv-game-center tv-game-center-forca">
                  <p className="game-category">
                    🪢 Jogo da Forca · Rodada {game.round} · Dica: <strong>{game.category}</strong>
                    {game.words.length > 1 && (
                      <strong>
                        {' '}
                        · Rodada {game.words.length === 2 ? 'dupla' : 'tripla'}:{' '}
                        {game.words.length} palavras!
                      </strong>
                    )}
                  </p>
                  <div className="word-lines" aria-label="Palavras secretas">
                    {toPublicState(game).maskedWords.map((line, lineIndex) => (
                      <div key={lineIndex} className="word-slots">
                        {line.map((letter, i) => (
                          <span
                            key={i}
                            className={`word-slot ${letter ? 'word-slot-filled' : ''} ${
                              game.phase === 'round-over' &&
                              !game.usedLetters.includes(game.words[lineIndex][i])
                                ? 'word-slot-revealed'
                                : ''
                            }`}
                          >
                            {letter ?? ''}
                          </span>
                        ))}
                      </div>
                    ))}
                  </div>

                  <p className="game-message">{game.lastMessage}</p>

                  <div className="wrong-letters">
                    <span className="muted">Letras erradas:</span>
                    {game.wrongLetters.length === 0 ? (
                      <span className="muted"> nenhuma ainda</span>
                    ) : (
                      game.wrongLetters.map((letter) => (
                        <span key={letter} className="wrong-letter">
                          {letter}
                        </span>
                      ))
                    )}
                  </div>

                  {game.phase === 'playing' ? (
                    <p className="turn-banner">
                      {(() => {
                        const current = players.find((pl) => pl.id === game.currentPlayerId)
                        if (!current) return 'Aguardando jogadores…'
                        const streak = game.lastMessage.includes('Joga de novo')
                        return `${current.avatar} Vez de ${current.name}${
                          streak ? ' — acertou, joga de novo! 🎯' : ''
                        }`
                      })()}
                    </p>
                  ) : (
                    <div className="btn-row">
                      <button className="btn btn-start" onClick={nextRound}>
                        Próxima rodada →
                      </button>
                    </div>
                  )}

                  <ul className="hangman-players" aria-label="Boneco de cada jogador">
                    {players.map((player) => {
                      const errors = game.errorsByPlayer[player.id] ?? 0
                      const eliminated = isEliminated(game.errorsByPlayer, player.id)
                      const isTurn =
                        game.phase === 'playing' && game.currentPlayerId === player.id
                      const isWinner = game.winnerId === player.id
                      return (
                        <li
                          key={player.id}
                          className={`hangman-player-card ${isTurn ? 'hangman-player-turn' : ''} ${
                            eliminated ? 'hangman-player-eliminated' : ''
                          } ${isWinner ? 'hangman-player-winner' : ''}`}
                          style={{ '--player-color': player.color } as React.CSSProperties}
                        >
                          <HangmanFigure errors={errors} />
                          <p className="hangman-player-name">
                            {player.avatar} {player.name}
                          </p>
                          <p className="hangman-player-meta">
                            {eliminated
                              ? '😵 enforcado'
                              : isWinner
                                ? '🏆 venceu'
                                : isTurn
                                  ? `🎯 na vez · Erros: ${errors}/${MAX_ERRORS}`
                                  : `Erros: ${errors}/${MAX_ERRORS}`}
                            {' · '}
                            {game.scores[player.id] ?? 0} pts
                          </p>
                        </li>
                      )
                    })}
                  </ul>
                </div>
                  </>
                )}

                {game.game !== 'forca' && game.game !== 'senha' && game.game !== 'tabu' && game.game !== 'perfil' && (
                  <Scoreboard
                    players={players}
                    scores={game.scores}
                    currentPlayerId={game.phase === 'playing' ? game.currentPlayerId : null}
                    winnerId={game.winnerId}
                  />
                )}
              </div>

              <div className="btn-row">
                <button className="btn btn-ghost" onClick={backToLobby}>
                  ← Voltar ao lobby
                </button>
                <button className="btn btn-ghost" onClick={newRoom}>
                  Nova sala
                </button>
              </div>
            </>
          ) : (
            <p className="muted center">Preparando o jogo…</p>
          )}
        </section>
      )}

      <footer className="tv-footer">
        Sala <strong>{code}</strong> · Tempo real: {transportName}
        {roomState === 'lobby' && (
          <>
            {' · '}
            <button className="link-btn" onClick={newRoom}>
              gerar nova sala
            </button>
          </>
        )}
      </footer>

      <TestPanel
        joinLink={joinUrl(code)}
        bots={bots}
        botTurnName={(() => {
          if (!game) return null
          if (game.game === 'quem' && game.phase !== 'round-over') {
            const isBot = (id: string) => bots.some((bot) => bot.id === id)
            const actor =
              game.phase === 'guessing'
                ? game.playerIds.find(
                    (id) => id !== game.guesserId && isBot(id) && !(id in game.guessVotes),
                  )
                : (game.playerIds.find(
                    (id) =>
                      id !== game.currentPlayerId && isBot(id) && !(id in game.votes),
                  ) ??
                  (isBot(game.currentPlayerId) ? game.currentPlayerId : undefined))
            return bots.find((bot) => bot.id === actor)?.name ?? null
          }
          if (game.game === 'perfil') {
            if (game.phase !== 'playing' && game.phase !== 'validating') return null
            const botId = game.playerIds.find(
              (id) =>
                bots.some((bot) => bot.id === id) && !game.blockedIds.includes(id),
            )
            return bots.find((bot) => bot.id === botId)?.name ?? 'Host'
          }
          if (game.game === 'tabu') {
            if (game.phase !== 'playing') return null
            const mestreId = mestreIdOf(game)
            return bots.find((bot) => bot.id === mestreId)?.name ?? null
          }
          if (game.game === 'senha') {
            if (game.phase !== 'playing') return null
            const dicaId = dicaIdOf(game)
            return bots.find((bot) => bot.id === dicaId)?.name ?? null
          }
          if (game.game === 'batalha' && game.phase === 'placing') {
            const waiting = game.duelists.find(
              (id) => !game.ready[id] && bots.some((bot) => bot.id === id),
            )
            return bots.find((bot) => bot.id === waiting)?.name ?? null
          }
          return game.phase === 'playing' &&
            bots.some((bot) => bot.id === game.currentPlayerId)
            ? (bots.find((bot) => bot.id === game.currentPlayerId)?.name ?? null)
            : null
        })()}
        onAddBot={addBot}
        onSimulateBotMove={simulateBotMove}
        onRemoveBots={removeBots}
      />
    </main>
  )
}
