import { motion } from 'framer-motion'
import { Lock, BarChart3, LogOut, Flag, Medal } from 'lucide-react'
import { MODULES, CONCEPTS } from '../content/index.js'
import { levelProgress } from '../game/scoring.js'
import { conceptUnlocked, bestMedalRank, nextGoalConcept } from '../game/progressLogic.js'
import { GOLD_RANK, medalByRank } from '../game/medals.js'
import { Icon } from '../components/icons.jsx'
import SoundToggle from '../components/SoundToggle.jsx'

export default function SkillMap({ student, progress, onPickConcept, onDashboard, onSwitchProfile }) {
  const lp = levelProgress(progress?.totals?.xp || 0)
  const goalId = nextGoalConcept(progress)
  const goal = goalId ? CONCEPTS[goalId] : null

  return (
    <div className="screen">
      <div className="topbar">
        <div className="brand"><span className="dot" /> Linear Quest</div>
        <div className="spacer" />
        <SoundToggle />
        <button className="btn ghost icon" title="Progress dashboard" onClick={onDashboard}><BarChart3 size={18} /></button>
        <button className="btn ghost icon" title="Switch player" onClick={onSwitchProfile}><LogOut size={18} /></button>
      </div>

      {/* player + level */}
      <div className="card pad" style={{ marginBottom: 12 }}>
        <div className="row" style={{ justifyContent: 'space-between' }}>
          <div><div className="h2">{student?.name}</div><div className="sub">Level {lp.level}</div></div>
          <div className="pill" style={{ color: 'var(--gold)' }}><Medal size={15} />&nbsp;{progress?.totals?.xp || 0} XP</div>
        </div>
        <div className="bar" style={{ marginTop: 12 }}><span style={{ width: `${Math.round(lp.pct * 100)}%` }} /></div>
        <div className="sub" style={{ marginTop: 6 }}>{lp.into} / {lp.span} XP to level {lp.level + 1}</div>
      </div>

      {/* current goal */}
      <div className="goal-banner">
        <Flag className="flag" size={22} />
        <div>
          {goal ? (
            <>
              <div style={{ fontWeight: 750 }}>Next goal: Silver on “{goal.title}”</div>
              <div className="sub">Clear it on Medium to unlock the next skill.</div>
            </>
          ) : (
            <>
              <div style={{ fontWeight: 750 }}>Every skill cleared to Silver! 🏆</div>
              <div className="sub">Now chase Gold — beat each one on Hard.</div>
            </>
          )}
        </div>
      </div>

      {MODULES.map((m) => {
        const cleared = m.concepts.filter((c) => bestMedalRank(progress, c.id) >= 0).length
        return (
          <div key={m.id} style={{ '--accent': m.accent }}>
            <div className="world">
              <Icon name={m.icon} size={20} style={{ color: m.accent }} />
              <div>
                <div className="wtitle">{m.title}</div>
                <div className="sub">{m.blurb}</div>
              </div>
              <div className="wprog">{cleared}/{m.concepts.length}</div>
            </div>

            <div className="tile-grid">
              {m.concepts.map((c, i) => {
                const open = conceptUnlocked(c.id, progress)
                const rank = bestMedalRank(progress, c.id)
                const med = medalByRank(rank)
                const mastered = rank >= GOLD_RANK
                const isNext = c.id === goalId && open
                const tcolor = !open ? 'var(--muted-2)' : med ? med.color : m.accent
                const cls = ['tile', !open && 'locked', med && 'earned', mastered && 'mastered', isNext && 'next']
                  .filter(Boolean)
                  .join(' ')
                return (
                  <motion.button
                    key={c.id}
                    className={cls}
                    style={{ '--tcolor': tcolor }}
                    onClick={() => open && onPickConcept(c.id)}
                    initial={{ opacity: 0, scale: 0.92 }}
                    animate={{ opacity: open ? 1 : 0.5, scale: 1 }}
                    transition={{ delay: i * 0.04 }}
                  >
                    {isNext && <div className="ribbon">START</div>}
                    {open && med && <span className="tpip"><Medal size={18} color={med.color} /></span>}
                    <div className="chip-ic">
                      {open ? <Icon name={c.icon} size={28} /> : <Lock size={24} />}
                    </div>
                    <div className="tname">{c.title}</div>
                    <div className="tfoot">
                      {!open ? (
                        <><Lock size={12} /> Needs Silver</>
                      ) : rank < 0 ? (
                        'Tap to start'
                      ) : (
                        <><Medal size={13} color={med.color} /> {med.name}</>
                      )}
                    </div>
                  </motion.button>
                )
              })}
            </div>
          </div>
        )
      })}

      <div className="sub center" style={{ marginTop: 26 }}>
        Tutorial = Rookie · Easy = Bronze · Medium = Silver · Hard = Gold
      </div>
    </div>
  )
}
