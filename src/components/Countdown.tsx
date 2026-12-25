import { useEffect, useState } from 'react'

export default function Countdown({ endsAt }: { endsAt: number }) {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 250)
    return () => window.clearInterval(timer)
  }, [])
  const seconds = Math.max(0, Math.ceil((endsAt - now) / 1000))
  return (
    <span className={`countdown ${seconds <= 10 ? 'countdown-low' : ''}`}>
      ⏱️ {seconds}s
    </span>
  )
}
