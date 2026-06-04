import { useEffect, useState } from 'react'
import { api } from './api.js'
import ProfileSelect from './screens/ProfileSelect.jsx'
import SkillMap from './screens/SkillMap.jsx'
import ModeSelect from './screens/ModeSelect.jsx'
import Play from './screens/Play.jsx'
import Result from './screens/Result.jsx'
import Dashboard from './screens/Dashboard.jsx'
import { conceptUnlocked, nextConceptId } from './game/progressLogic.js'
import { emptyProgress, loadProgressLocal, saveProgressLocal, applySession } from './game/localProgress.js'

function useStored(key, init) {
  const [v, setV] = useState(() => {
    try {
      const s = localStorage.getItem(key)
      return s != null ? JSON.parse(s) : init
    } catch {
      return init
    }
  })
  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(v))
    } catch {
      /* ignore */
    }
  }, [key, v])
  return [v, setV]
}

export default function App() {
  const [student, setStudent] = useStored('lq.student', null)
  const [screen, setScreen] = useState(student ? 'map' : 'profile')
  const [progress, setProgress] = useState(emptyProgress)
  const [sel, setSel] = useState({ conceptId: null, mode: null, runId: 0 })
  const [result, setResult] = useState(null)

  // Local progress is authoritative (instant unlock, works offline). On load we
  // also make sure the server knows this player (so the dashboard can log), and
  // hydrate from the server only if there's nothing local yet (e.g. new device).
  useEffect(() => {
    if (!student) return
    const local = loadProgressLocal(student)
    setProgress(local)
    ;(async () => {
      try {
        // Reconcile the server id by name (idempotent) so saves + dashboard work
        // even after a server restart / DB reset.
        const s = await api.createStudent(student.name)
        if (s?.id && s.id !== student.id) setStudent(s)
        // First time on this device with nothing local? hydrate from the server.
        if ((local.totals?.sessions || 0) === 0 && s?.id) {
          const srv = await api.progress(s.id)
          if ((srv?.totals?.sessions || 0) > 0) {
            setProgress(srv)
            saveProgressLocal(student, srv)
          }
        }
      } catch {
        /* offline: local progress is the source of truth, game still works */
      }
    })()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [student?.name])

  const pickProfile = (s) => {
    setStudent(s)
    setScreen('map')
  }
  const switchProfile = () => {
    setStudent(null)
    setProgress(emptyProgress())
    setScreen('profile')
  }

  const pickConcept = (conceptId) => {
    setSel((s) => ({ ...s, conceptId }))
    setScreen('mode')
  }
  const pickMode = (mode) => {
    setSel((s) => ({ ...s, mode, runId: s.runId + 1 }))
    setScreen('play')
  }

  const onFinish = async (res) => {
    setResult(res)
    setScreen('result')
    // Local progress is the source of truth — unlock happens immediately.
    setProgress((prev) => {
      const next = applySession(prev, res)
      saveProgressLocal(student, next)
      return next
    })
    // Best-effort server log for the tutor dashboard (never blocks gameplay).
    if (student?.id) {
      try {
        await api.saveSession({
          studentId: student.id,
          conceptId: res.conceptId,
          mode: res.mode,
          outcome: res.outcome,
          totalMs: res.totalMs,
          score: res.score,
          xp: res.xp,
          medal: res.medalRank,
          attempts: res.attempts.map((a) => ({
            stepType: a.stepType,
            stepKind: a.stepKind,
            prompt: a.prompt,
            expected: a.expected,
            given: a.given,
            correct: a.correct,
            timedOut: a.timedOut,
            hintsUsed: a.hintsUsed,
            timeMs: a.timeMs,
          })),
        })
      } catch {
        /* offline: progress already saved locally */
      }
    }
  }

  const playAgain = () => {
    setSel((s) => ({ ...s, runId: s.runId + 1 }))
    setScreen('play')
  }
  const setMode = (modeId) => {
    setSel((s) => ({ ...s, mode: modeId, runId: s.runId + 1 }))
    setScreen('play')
  }
  const goConcept = (id) => {
    setSel((s) => ({ ...s, conceptId: id }))
    setScreen('mode')
  }

  switch (screen) {
    case 'profile':
      return <ProfileSelect onPick={pickProfile} />
    case 'map':
      return (
        <SkillMap
          student={student}
          progress={progress}
          onPickConcept={pickConcept}
          onDashboard={() => setScreen('dashboard')}
          onSwitchProfile={switchProfile}
        />
      )
    case 'mode':
      return <ModeSelect conceptId={sel.conceptId} onPickMode={pickMode} onBack={() => setScreen('map')} />
    case 'play':
      return (
        <Play
          student={student}
          conceptId={sel.conceptId}
          mode={sel.mode}
          runId={sel.runId}
          onFinish={onFinish}
          onQuit={() => setScreen('mode')}
        />
      )
    case 'result': {
      const nxt = result ? nextConceptId(result.conceptId) : null
      const nextUnlocked = nxt && conceptUnlocked(nxt, progress) ? nxt : null
      return (
        <Result
          result={result}
          onAgain={playAgain}
          onMap={() => setScreen('map')}
          onSetMode={setMode}
          onConcept={goConcept}
          nextConceptId={nextUnlocked}
        />
      )
    }
    case 'dashboard':
      return <Dashboard student={student} onBack={() => setScreen('map')} />
    default:
      return null
  }
}
