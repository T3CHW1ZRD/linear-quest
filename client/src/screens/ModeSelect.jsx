import { motion } from 'framer-motion'
import { ArrowLeft } from 'lucide-react'
import { MODES, MODE_ORDER } from '../game/modes.js'
import { CONCEPTS } from '../content/index.js'
import { Icon } from '../components/icons.jsx'

const multLabel = (mult) => (mult === Infinity ? '∞ no timer' : `${mult}× time`)

export default function ModeSelect({ conceptId, onPickMode, onBack }) {
  const c = CONCEPTS[conceptId]
  return (
    <div className="screen" style={{ '--accent': c.accent }}>
      <div className="topbar">
        <button className="btn ghost icon" onClick={onBack}><ArrowLeft size={18} /></button>
        <div>
          <div className="h2">{c.title}</div>
          <div className="sub">{c.moduleTitle} · {c.blurb}</div>
        </div>
      </div>

      <div className="h1" style={{ margin: '6px 0 16px' }}>Choose your clock</div>
      <div className="col gap-m">
        {MODE_ORDER.map((id, i) => {
          const m = MODES[id]
          return (
            <motion.button
              key={id}
              className="mode-card row"
              style={{ '--accent': m.color, justifyContent: 'space-between' }}
              onClick={() => onPickMode(id)}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.05 }}
              whileTap={{ scale: 0.99 }}
            >
              <div className="row" style={{ gap: 14 }}>
                <div className="icon" style={{ width: 46, height: 46, borderRadius: 12, display: 'grid', placeItems: 'center', background: `color-mix(in srgb, ${m.color} 22%, transparent)`, color: m.color, border: `1px solid color-mix(in srgb, ${m.color} 40%, transparent)` }}>
                  <Icon name={m.icon} size={22} />
                </div>
                <div style={{ textAlign: 'left' }}>
                  <div className="name" style={{ color: m.color }}>{m.name}</div>
                  <div className="time">{m.blurb}</div>
                </div>
              </div>
              <div className="pill">{multLabel(m.mult)}</div>
            </motion.button>
          )
        })}
      </div>
    </div>
  )
}
