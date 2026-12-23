import { Link, Navigate, Route, Routes } from 'react-router-dom'
import PlayerPage from './pages/PlayerPage'
import TvPage from './pages/TvPage'

function Home() {
  return (
    <main className="home">
      <h1 className="logo logo-big">🎉 Party Game</h1>
      <p className="muted center">
        A TV é a tela principal. O celular de cada jogador é o controle.
      </p>
      <div className="home-cards">
        <Link className="home-card" to="/tv">
          <span className="home-card-emoji">📺</span>
          <strong>Sou a TV</strong>
          <span className="muted">Criar uma sala e mostrar o QR Code</span>
        </Link>
        <Link className="home-card" to="/jogar">
          <span className="home-card-emoji">📱</span>
          <strong>Sou jogador</strong>
          <span className="muted">Entrar numa sala com o código</span>
        </Link>
      </div>
    </main>
  )
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/tv" element={<TvPage />} />
      <Route path="/jogar" element={<PlayerPage />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
