// ---------------------------------------------------------------------------
// Game modes. Modes only change the CLOCK, not the math difficulty. Each step
// has a base time (harder step kinds get more); the mode multiplies it.
// Tutorial has no timer at all.
// ---------------------------------------------------------------------------

// BASE = a "fast but achievable" solve time per step kind, in seconds. These
// are the calibration knobs: run `node server/src/calibrate.mjs` after some
// untimed Tutorial play and replace these with the student's real fast times.
// Hard ≈ BASE (you must be near your best), Medium ≈ 2× (a focused student's
// reach — the Silver gate), Easy ≈ 3× (relaxed). Longer problems have more
// steps, so they automatically get proportionally more total time.
// BASE seconds per step kind = the TUTOR's fast solve time (calibrated from real
// play via server/src/calibrate.mjs). Hard ≈ this (tight), Medium = a generous
// stretch goal for the student (the Silver gate), Easy = very relaxed. Re-run
// the calibrator on the STUDENT's play later to loosen these if needed.
const KIND_SECONDS = {
  'isolate-op': 3,
  'equation-after': 5,
  'solve-op': 3,
  'solve-value': 3,
  'isolate-var': 8,         // rearrange a·x+b·y=c to x = …y + …
  'substitute-simplify': 17,
  'solve-y': 6,
  'back-substitute': 12,
  'elim-multipliers': 7,
  'elim-addsub': 4,
  'elim-combine': 12,       // add/subtract the lined-up equations down to one variable
}
const TYPE_SECONDS = { 'op-builder': 4, blanks: 8, choice: 4, number: 5 }

export const MODES = {
  tutorial: { id: 'tutorial', name: 'Tutorial', mult: Infinity, icon: 'GraduationCap', color: '#34d399', blurb: 'No timer. Hints on. Just learn the moves.' },
  easy: { id: 'easy', name: 'Easy', mult: 7.0, icon: 'Smile', color: '#38bdf8', blurb: 'Loads of time. Build confidence.' },
  medium: { id: 'medium', name: 'Medium', mult: 4.0, icon: 'Gauge', color: '#fbbf24', blurb: 'A real pace — clear this for Silver.' },
  hard: { id: 'hard', name: 'Hard', mult: 1.2, icon: 'Flame', color: '#fb7185', blurb: 'Tutor-fast, or you lose. Earns Gold.' },
}
export const MODE_ORDER = ['tutorial', 'easy', 'medium', 'hard']

export const stepBaseSeconds = (step) =>
  KIND_SECONDS[step.kind] ?? TYPE_SECONDS[step.type] ?? 12

/** Per-step time budget in ms for a mode (Infinity in Tutorial). */
export function timeForStep(step, modeId) {
  const m = MODES[modeId]
  if (!m || m.mult === Infinity) return Infinity
  return Math.round(stepBaseSeconds(step) * m.mult) * 1000
}

// Speed tiers — beating these earns gold/silver regardless of the mode played,
// so speed is always rewarded even on Easy.
export const goldThresholdMs = (step) => Math.round(stepBaseSeconds(step) * MODES.hard.mult) * 1000
export const silverThresholdMs = (step) => Math.round(stepBaseSeconds(step) * MODES.medium.mult) * 1000
