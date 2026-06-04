import { Medal, Infinity as InfinityIcon } from 'lucide-react'
import { medalByRank } from '../game/medals.js'

// Depleting countdown ring. Green → amber → red as time runs low.
export function TimerRing({ fraction, remainingMs, infinite }) {
  const R = 36
  const C = 2 * Math.PI * R
  const color = fraction > 0.5 ? 'var(--good)' : fraction > 0.25 ? 'var(--gold)' : 'var(--bad)'
  const secs = Math.ceil((remainingMs || 0) / 1000)
  return (
    <div className={`ring-wrap ${infinite ? 'infinite' : ''}`}>
      <svg width="84" height="84" viewBox="0 0 84 84">
        <circle cx="42" cy="42" r={R} fill="none" stroke="var(--ring-track, rgba(255,255,255,0.12))" strokeWidth="7" />
        {!infinite && (
          <circle
            cx="42"
            cy="42"
            r={R}
            fill="none"
            stroke={color}
            strokeWidth="7"
            strokeLinecap="round"
            strokeDasharray={C}
            strokeDashoffset={C * (1 - fraction)}
            transform="rotate(-90 42 42)"
            style={{ transition: 'stroke 0.3s linear' }}
          />
        )}
      </svg>
      <div className="label" style={{ color: infinite ? 'var(--muted)' : color }}>
        {infinite ? <InfinityIcon size={26} /> : secs}
      </div>
    </div>
  )
}

// Medal badge (Rookie/Bronze/Silver/Gold). Renders nothing for rank < 0 / null.
export function MedalBadge({ rank, size = 22, showName = false }) {
  const m = medalByRank(rank)
  if (!m) return null
  return (
    <span className="row" style={{ gap: 6, alignItems: 'center' }}>
      <Medal size={size} color={m.color} strokeWidth={2.2} />
      {showName && <span style={{ color: m.color, fontWeight: 750 }}>{m.name}</span>}
    </span>
  )
}
