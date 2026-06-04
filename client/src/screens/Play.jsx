import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Lightbulb, Eye, Check, X, Flame, ArrowLeft, Clock } from 'lucide-react'
import { generateProblem, checkStep, answerText, CONCEPTS } from '../content/index.js'
import { MathContext } from '../components/MathExpr.jsx'
import { OpBuilder, Blanks, NumberInput, ChoiceButtons } from '../components/widgets.jsx'
import { TimerRing } from '../components/indicators.jsx'
import { timeForStep } from '../game/modes.js'
import { stepXp, MODE_XP } from '../game/scoring.js'
import { medalForWin } from '../game/medals.js'
import { useTimer } from '../game/useTimer.js'
import { play } from '../game/sfx.js'

const GLYPH = { '+': '+', '-': '−', '*': '×', '/': '÷' }

function givenText(step, a) {
  if (a == null) return ''
  switch (step.type) {
    case 'op-builder':
      return `${GLYPH[a.op] || a.op || '?'} ${a.value ?? ''}`.trim()
    case 'blanks':
      return Array.isArray(a) ? a.join(', ') : ''
    default:
      return String(a)
  }
}

function isReady(step, a) {
  switch (step.type) {
    case 'op-builder':
      return a && a.op != null && String(a.value).trim() !== '' && String(a.value) !== '-'
    case 'blanks': {
      const n = step.template.parts.filter((p) => p.blank != null).length
      return Array.isArray(a) && a.length === n && a.every((v) => String(v).trim() !== '' && v !== '-')
    }
    case 'number':
      return a != null && String(a).trim() !== '' && a !== '-'
    default:
      return true
  }
}

export default function Play({ student, conceptId, mode, runId, onFinish, onQuit }) {
  const concept = CONCEPTS[conceptId]
  const problem = useMemo(() => generateProblem(conceptId), [conceptId, runId])
  const steps = problem.steps

  const [stepIndex, setStepIndex] = useState(0)
  const [answer, setAnswer] = useState(null)
  const [phase, setPhase] = useState('answering') // answering | correct | lost
  const [shake, setShake] = useState(false)
  const [combo, setCombo] = useState(0)
  const [revealed, setRevealed] = useState(false)

  const attemptsRef = useRef([])
  const wrongRef = useRef(0)
  const hintsRef = useRef(0)
  const startRef = useRef(performance.now())
  const advanceRef = useRef(null)

  const step = steps[stepIndex]
  const isTutorial = mode === 'tutorial'
  const duration = timeForStep(step, mode)

  // reset per-step bookkeeping when the step changes
  useEffect(() => {
    const blankCount = step.template?.parts.filter((p) => p.blank != null).length || 0
    setAnswer(step.type === 'blanks' ? Array(blankCount).fill('') : null)
    setRevealed(false)
    wrongRef.current = 0
    hintsRef.current = 0
    startRef.current = performance.now()
  }, [stepIndex]) // eslint-disable-line

  useEffect(() => () => clearTimeout(advanceRef.current), [])

  const recordAttempt = (correct, timedOut) => ({
    stepType: step.type,
    stepKind: step.kind,
    prompt: step.prompt,
    expected: answerText(step),
    given: givenText(step, answer),
    correct,
    timedOut,
    hintsUsed: hintsRef.current,
    wrongAttempts: wrongRef.current,
    timeMs: Math.round(performance.now() - startRef.current),
    streakAtSolve: correct && wrongRef.current === 0 ? combo + 1 : 0,
  })

  const finish = useCallback(
    (outcome, attempts) => {
      play(outcome === 'win' ? 'win' : 'lose')
      const baseXp = attempts.reduce(
        (sum, a, i) => sum + (a.correct ? stepXp(steps[i], a, a.streakAtSolve) : 0),
        0,
      )
      const xp = Math.round(baseXp * (MODE_XP[mode] ?? 1))
      const medal = outcome === 'win' ? medalForWin(mode) : null
      const totalMs = attempts.reduce((s, a) => s + a.timeMs, 0)
      onFinish({
        outcome,
        conceptId,
        mode,
        steps,
        attempts,
        given: problem.given,
        solution: problem.solution,
        totalMs,
        xp,
        medal: medal?.key ?? null,
        medalRank: medal ? medal.rank : 0,
        score: xp,
      })
    },
    [steps, conceptId, mode, problem, onFinish],
  )

  const submit = useCallback(
    (forced) => {
      if (phase !== 'answering') return
      const value = forced !== undefined ? forced : answer
      if (forced === undefined && !isReady(step, value)) return
      const ok = checkStep(step, value)
      if (!ok) {
        wrongRef.current += 1
        setCombo(0)
        setShake(true)
        play('wrong')
        setTimeout(() => setShake(false), 420)
        return
      }
      play('correct')
      const attempt = {
        ...recordAttempt(true, false),
        given: givenText(step, value),
      }
      const attempts = [...attemptsRef.current, attempt]
      attemptsRef.current = attempts
      setCombo((c) => (attempt.wrongAttempts === 0 ? c + 1 : 0))
      setPhase('correct')
      advanceRef.current = setTimeout(() => {
        if (stepIndex + 1 >= steps.length) finish('win', attempts)
        else {
          setStepIndex((i) => i + 1)
          setPhase('answering')
        }
      }, 620)
    },
    [phase, answer, step, stepIndex, steps, finish, combo],
  )

  const onTimeout = useCallback(() => {
    if (phase !== 'answering') return
    const attempts = [...attemptsRef.current, recordAttempt(false, true)]
    attemptsRef.current = attempts
    setPhase('lost')
    advanceRef.current = setTimeout(() => finish('loss', attempts), 1300)
  }, [phase, step, answer, finish])

  // timer
  const { remaining, fraction } = useTimer({
    durationMs: duration,
    running: phase === 'answering',
    resetKey: stepIndex,
    onExpire: onTimeout,
  })

  // keyboard: Enter submits; number keys pick a choice
  useEffect(() => {
    const onKey = (e) => {
      if (phase !== 'answering') return
      if (e.key === 'Enter') {
        if (step.type !== 'choice') submit()
      } else if (step.type === 'choice' && /^[1-9]$/.test(e.key)) {
        const opt = step.options[Number(e.key) - 1]
        if (opt) submit(opt.id)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [phase, step, submit])

  const useHint = () => {
    hintsRef.current = Math.max(hintsRef.current, 1)
    setRevealed('hint')
  }
  const showMe = () => {
    hintsRef.current = Math.max(hintsRef.current, 2)
    setRevealed('answer')
  }

  const ready = isReady(step, answer)

  return (
    <div className="screen" style={{ '--accent': concept.accent }}>
      {/* top bar: quit, progress dots, timer */}
      <div className="topbar">
        <button className="btn ghost icon" onClick={onQuit} title="Quit">
          <ArrowLeft size={18} />
        </button>
        <div className="col" style={{ gap: 6 }}>
          <div className="h2">{concept.title}</div>
          <div className="steps-dots">
            {steps.map((_, i) => (
              <span key={i} className={`d ${i < stepIndex ? 'done' : i === stepIndex ? 'cur' : ''}`} />
            ))}
          </div>
        </div>
        <div className="spacer" />
        {combo >= 2 && (
          <motion.div className="pill streak" initial={{ scale: 0.6 }} animate={{ scale: 1 }} key={combo}>
            <Flame size={15} /> {combo}× combo
          </motion.div>
        )}
        <TimerRing fraction={fraction} remainingMs={remaining} infinite={duration === Infinity} />
      </div>

      {/* step card */}
      <AnimatePresence mode="wait">
        <motion.div
          key={stepIndex}
          className={`card pad ${shake ? 'shake' : ''}`}
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -16 }}
          transition={{ duration: 0.22 }}
        >
          <div className="sub" style={{ marginBottom: 14 }}>
            Step {stepIndex + 1} of {steps.length}
          </div>
          <p className="h2" style={{ marginBottom: 18, lineHeight: 1.35 }}>
            {step.prompt}
          </p>

          <div className="center" style={{ margin: '8px 0 26px' }}>
            <MathContext context={step.context} />
          </div>

          {/* the answer widget */}
          <div style={{ margin: '6px 0 8px' }}>
            {step.type === 'op-builder' && <OpBuilder step={step} value={answer} onChange={setAnswer} />}
            {step.type === 'blanks' && <Blanks step={step} value={answer} onChange={setAnswer} />}
            {step.type === 'number' && <NumberInput step={step} value={answer} onChange={setAnswer} />}
            {step.type === 'choice' && <ChoiceButtons step={step} onSubmit={(id) => submit(id)} />}
          </div>

          {/* tutorial helpers */}
          {isTutorial && (
            <div className="row" style={{ justifyContent: 'center', marginTop: 14, gap: 10 }}>
              <button className="btn ghost" onClick={useHint}>
                <Lightbulb size={16} /> Hint
              </button>
              <button className="btn ghost" onClick={showMe}>
                <Eye size={16} /> Show me
              </button>
            </div>
          )}
          <AnimatePresence>
            {revealed && (
              <motion.div
                className="card pad"
                style={{ marginTop: 14, background: 'var(--panel-2)' }}
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
              >
                <div className="sub">{revealed === 'hint' ? 'Hint' : 'Answer'}</div>
                <div style={{ marginTop: 6 }}>
                  {revealed === 'hint' ? step.hint : `${answerText(step)} — ${step.explain}`}
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* check button (not for choice, which auto-submits) */}
          {step.type !== 'choice' && (
            <button
              className="btn primary big"
              style={{ marginTop: 20 }}
              disabled={!ready || phase !== 'answering'}
              onClick={() => submit()}
            >
              <Check size={18} /> Check
            </button>
          )}
        </motion.div>
      </AnimatePresence>

      {/* feedback overlays */}
      <AnimatePresence>
        {phase === 'correct' && (
          <motion.div
            className="pop"
            style={overlayStyle}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <div style={{ ...badge, background: 'var(--good)' }}>
              <Check size={44} color="#04210f" />
            </div>
          </motion.div>
        )}
        {phase === 'lost' && (
          <motion.div style={overlayStyle} initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
            <motion.div className="col center" initial={{ scale: 0.7 }} animate={{ scale: 1 }} style={{ gap: 12 }}>
              <div style={{ ...badge, background: 'var(--bad)' }}>
                <Clock size={44} color="#2a0710" />
              </div>
              <div className="h1">Time's up!</div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

const overlayStyle = {
  position: 'fixed',
  inset: 0,
  display: 'grid',
  placeItems: 'center',
  pointerEvents: 'none',
  zIndex: 30,
}
const badge = {
  width: 92,
  height: 92,
  borderRadius: '50%',
  display: 'grid',
  placeItems: 'center',
  boxShadow: '0 16px 40px -8px rgba(0,0,0,0.5)',
}
