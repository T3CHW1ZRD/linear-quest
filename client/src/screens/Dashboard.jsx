import { useEffect, useState } from 'react'
import { ArrowLeft, Clock, Target, Zap, TrendingUp } from 'lucide-react'
import { api } from '../api.js'
import { CONCEPTS } from '../content/index.js'
import { kindLabel } from '../components/labels.js'
import { medalByRank } from '../game/medals.js'

const fmtMs = (ms) => (ms == null ? '—' : `${(ms / 1000).toFixed(1)}s`)
const conceptTitle = (id) => CONCEPTS[id]?.title || id

function Stat({ icon, label, value }) {
  return (
    <div className="card pad center" style={{ flex: 1 }}>
      <div className="muted" style={{ display: 'flex', justifyContent: 'center', marginBottom: 6 }}>{icon}</div>
      <div className="h2" style={{ fontSize: 22 }}>{value}</div>
      <div className="sub">{label}</div>
    </div>
  )
}

export default function Dashboard({ student, onBack }) {
  const [data, setData] = useState(null)
  const [error, setError] = useState(false)

  useEffect(() => {
    api.dashboard(student.id).then(setData).catch(() => setError(true))
  }, [student.id])

  if (error) {
    return (
      <div className="screen">
        <div className="topbar"><button className="btn ghost icon" onClick={onBack}><ArrowLeft size={18} /></button><div className="h2">Progress</div></div>
        <div className="card pad center sub">No saved data yet (or server offline). Play a few rounds first!</div>
      </div>
    )
  }
  if (!data) return <div className="screen"><div className="sub center" style={{ marginTop: 60 }}>Loading…</div></div>

  const { totals, byStepKind = [], byConcept = [], recent = [] } = data
  const winRate = totals.plays ? Math.round((100 * totals.wins) / totals.plays) : 0
  const slowMax = Math.max(...byStepKind.map((s) => s.avgMs), 1)

  return (
    <div className="screen">
      <div className="topbar">
        <button className="btn ghost icon" onClick={onBack}><ArrowLeft size={18} /></button>
        <div>
          <div className="h2">{student.name}'s progress</div>
          <div className="sub">{totals.plays} problems played</div>
        </div>
      </div>

      <div className="row gap-m" style={{ marginBottom: 18 }}>
        <Stat icon={<Target size={18} />} label="Win rate" value={`${winRate}%`} />
        <Stat icon={<Clock size={18} />} label="Avg solve" value={fmtMs(totals.avgWinMs)} />
        <Stat icon={<Zap size={18} />} label="Total XP" value={totals.xp || 0} />
      </div>

      {/* Where he's slow — the tutor's-eye view */}
      <div className="card pad" style={{ marginBottom: 18 }}>
        <div className="h2" style={{ marginBottom: 4 }}>Where the time goes</div>
        <div className="sub" style={{ marginBottom: 14 }}>Average time per step type — longest at the top is the bottleneck.</div>
        {byStepKind.length === 0 && <div className="sub">No steps logged yet.</div>}
        <div className="col gap-m">
          {byStepKind.map((s) => (
            <div key={s.stepKind} className="col" style={{ gap: 6 }}>
              <div className="row" style={{ justifyContent: 'space-between' }}>
                <span className="sub" style={{ color: 'var(--text)' }}>{kindLabel(s.stepKind)}</span>
                <span className="sub" style={{ fontVariantNumeric: 'tabular-nums' }}>
                  {fmtMs(s.avgMs)} · {s.accuracy}%{s.timeouts ? ` · ${s.timeouts} timeout${s.timeouts > 1 ? 's' : ''}` : ''}
                </span>
              </div>
              <div className="bar">
                <span style={{ width: `${Math.max(6, (s.avgMs / slowMax) * 100)}%`, background: s.accuracy < 70 ? 'var(--bad)' : 'var(--accent)' }} />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* per concept */}
      <div className="card pad" style={{ marginBottom: 18 }}>
        <div className="h2" style={{ marginBottom: 14 }}>By skill</div>
        <div className="col gap-s">
          {byConcept.map((c) => (
            <div key={c.conceptId} className="row" style={{ justifyContent: 'space-between' }}>
              <span>{conceptTitle(c.conceptId)}</span>
              <span className="sub" style={{ fontVariantNumeric: 'tabular-nums' }}>
                {c.wins}/{c.plays} won · {fmtMs(c.avgTimeMs)}
              </span>
            </div>
          ))}
          {byConcept.length === 0 && <div className="sub">Nothing yet.</div>}
        </div>
      </div>

      {/* recent */}
      <div className="card pad">
        <div className="h2" style={{ marginBottom: 14 }}><TrendingUp size={16} /> Recent rounds</div>
        <div className="col gap-s">
          {recent.map((r) => (
            <div key={r.id} className="row" style={{ justifyContent: 'space-between' }}>
              <span className="sub" style={{ color: 'var(--text)' }}>{conceptTitle(r.conceptId)} <span className="muted">· {r.mode}</span></span>
              <span className="sub" style={{ fontVariantNumeric: 'tabular-nums', color: r.outcome === 'win' ? (medalByRank(r.medal)?.color || 'var(--good)') : 'var(--bad)' }}>
                {r.outcome === 'win' ? `${medalByRank(r.medal)?.name || ''} · ${fmtMs(r.totalMs)}` : 'lost'}
              </span>
            </div>
          ))}
          {recent.length === 0 && <div className="sub">Nothing yet.</div>}
        </div>
      </div>
    </div>
  )
}
