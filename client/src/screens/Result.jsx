import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import { RotateCcw, Map, ArrowUp, ArrowRight, ArrowDown, Zap, Medal } from 'lucide-react'
import { MedalBadge } from '../components/indicators.jsx'
import Confetti from '../components/Confetti.jsx'
import { stepTier } from '../game/scoring.js'
import { CONCEPTS } from '../content/index.js'
import { MODES, MODE_ORDER } from '../game/modes.js'
import { SILVER_RANK, GOLD_RANK, medalByRank } from '../game/medals.js'
import { kindLabel } from '../components/labels.js'

const TIER_COLOR = ['var(--bad)', 'var(--bronze)', 'var(--silver)', 'var(--gold)']

function useCountUp(target, ms = 800) {
  const [n, setN] = useState(0)
  useEffect(() => {
    let raf
    const start = performance.now()
    const tick = (t) => {
      const p = Math.min(1, (t - start) / ms)
      setN(Math.round(target * (1 - Math.pow(1 - p, 3))))
      if (p < 1) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [target, ms])
  return n
}

export default function Result({ result, onAgain, onMap, onSetMode, onConcept, nextConceptId }) {
  const xp = useCountUp(result?.xp || 0)
  if (!result) return null
  const { outcome, steps, attempts, medalRank, conceptId, mode } = result
  const won = outcome === 'win'
  const concept = CONCEPTS[conceptId]
  const maxMs = Math.max(...attempts.map((a) => a.timeMs), 1)
  const lostIdx = attempts.findIndex((a) => a.timedOut)
  const medal = medalByRank(medalRank)

  const i = MODE_ORDER.indexOf(mode)
  const upMode = MODE_ORDER[i + 1] || null
  const downMode = MODE_ORDER[i - 1] || null

  // a short nudge toward the next goal
  let nudge = ''
  if (won) {
    if (medalRank >= GOLD_RANK) nudge = 'Gold — you’ve mastered this skill! 🏆'
    else if (medalRank >= SILVER_RANK) nudge = 'Silver! The next skill is unlocked.'
    else nudge = `Clear it on ${MODES.medium.name} to earn Silver and unlock the next skill.`
  }

  return (
    <div className="screen" style={{ '--accent': concept.accent }}>
      {won && <Confetti count={medalRank >= GOLD_RANK ? 80 : 46} />}

      <motion.div className="center" initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} style={{ margin: '10px 0 16px' }}>
        <div className="sub">{concept.title} · {MODES[mode].name}</div>
        <div className="h1" style={{ fontSize: 32, marginTop: 4 }}>{won ? 'Solved!' : 'Out of time'}</div>

        {won ? (
          <motion.div
            initial={{ scale: 0.4, rotate: -12 }}
            animate={{ scale: 1, rotate: 0 }}
            transition={{ type: 'spring', stiffness: 240, damping: 13, delay: 0.12 }}
            style={{ marginTop: 14, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6 }}
          >
            <Medal size={84} color={medal.color} strokeWidth={1.7} />
            <div className="h2" style={{ color: medal.color, fontSize: 22 }}>{medal.name} medal</div>
          </motion.div>
        ) : (
          <div className="sub" style={{ marginTop: 8 }}>
            The clock ran out on “{kindLabel(steps[lostIdx]?.kind) || 'a step'}”. Try again!
          </div>
        )}

        {nudge && <div className="sub" style={{ marginTop: 12, maxWidth: 420, marginInline: 'auto' }}>{nudge}</div>}
        <div className="pill" style={{ marginTop: 14, fontSize: 16, color: 'var(--gold)' }}>
          <Zap size={16} /> +{xp} XP
        </div>
      </motion.div>

      <div className="card pad">
        <div className="h2" style={{ marginBottom: 14 }}>Time per step</div>
        <div className="col gap-m">
          {steps.map((s, idx) => {
            const a = attempts[idx]
            const tier = a ? stepTier(s, a) : 0
            const done = !!a
            const color = a?.timedOut ? 'var(--bad)' : TIER_COLOR[tier]
            const secs = a ? (a.timeMs / 1000).toFixed(1) : '—'
            return (
              <div key={idx} className="col" style={{ gap: 6 }}>
                <div className="row" style={{ justifyContent: 'space-between' }}>
                  <span className="sub" style={{ color: done ? 'var(--text)' : 'var(--muted-2)' }}>
                    {idx + 1}. {kindLabel(s.kind)}
                    {a?.wrongAttempts > 0 && <span className="muted"> · {a.wrongAttempts} miss{a.wrongAttempts > 1 ? 'es' : ''}</span>}
                  </span>
                  <span className="sub" style={{ fontVariantNumeric: 'tabular-nums', color }}>{done ? `${secs}s` : ''}</span>
                </div>
                <div className="bar">
                  <motion.span
                    style={{ background: color }}
                    initial={{ width: 0 }}
                    animate={{ width: `${done ? Math.max(6, (a.timeMs / maxMs) * 100) : 0}%` }}
                    transition={{ delay: 0.2 + idx * 0.08, duration: 0.5 }}
                  />
                </div>
              </div>
            )
          })}
        </div>
        <div className="row" style={{ justifyContent: 'space-between', marginTop: 16 }}>
          <span className="sub">Total time</span>
          <span style={{ fontWeight: 750, fontVariantNumeric: 'tabular-nums' }}>{(result.totalMs / 1000).toFixed(1)}s</span>
        </div>
      </div>

      {/* CTAs — push toward the next difficulty / skill */}
      <div className="col gap-s" style={{ marginTop: 18 }}>
        {won && upMode && (
          <button className="btn primary big" style={{ '--accent': MODES[upMode].color }} onClick={() => onSetMode(upMode)}>
            <ArrowUp size={18} /> Level up — try {MODES[upMode].name}
          </button>
        )}
        {won && !upMode && nextConceptId && (
          <button className="btn primary big" onClick={() => onConcept(nextConceptId)}>
            <ArrowRight size={18} /> Next skill: {CONCEPTS[nextConceptId].title}
          </button>
        )}
        {!won && (
          <button className="btn primary big" onClick={onAgain}>
            <RotateCcw size={18} /> Try again
          </button>
        )}

        <div className="grid2">
          {won ? (
            <button className="btn" onClick={onAgain}><RotateCcw size={18} /> Play again</button>
          ) : downMode ? (
            <button className="btn" onClick={() => onSetMode(downMode)}><ArrowDown size={18} /> Easier: {MODES[downMode].name}</button>
          ) : (
            <button className="btn" onClick={onAgain}><RotateCcw size={18} /> Retry</button>
          )}
          <button className="btn ghost" onClick={onMap}><Map size={18} /> Skill map</button>
        </div>
      </div>
    </div>
  )
}
