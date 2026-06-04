// ---------------------------------------------------------------------------
// The step model. A Problem is an ordered list of Steps; each Step uses one of
// four input widgets. Grading is exact because every answer is structured
// (no free-text algebra parsing). checkStep() is the single source of truth
// for "is this answer correct", used by both the UI and the tests.
// ---------------------------------------------------------------------------

export const STEP_TYPES = ['op-builder', 'blanks', 'choice', 'number']

/** Parse a user-entered integer, tolerant of spaces, unicode minus, "+". */
export function toInt(raw) {
  if (raw === null || raw === undefined) return NaN
  const s = String(raw).trim().replace(/−/g, '-').replace(/^\+/, '')
  if (!/^-?\d+$/.test(s)) return NaN
  return parseInt(s, 10)
}

/**
 * Validate a student's answer against a step.
 * @param step  a step object produced by the generators
 * @param given the structured answer from the widget
 * @returns boolean
 */
export function checkStep(step, given) {
  // A step may supply its own validator (used by elimination, where several
  // multiplier pairs are equally correct). It takes precedence.
  if (typeof step.accept === 'function') return step.accept(given)

  switch (step.type) {
    case 'op-builder': {
      // given: { op: '+'|'-'|'*'|'/', value: number }
      if (!given || given.op == null) return false
      const v = toInt(given.value)
      if (Number.isNaN(v)) return false
      const a = step.answer
      if (a.kind === 'additive') {
        // Adding -10 and subtracting 10 are the same move — accept either.
        if (given.op !== '+' && given.op !== '-') return false
        const delta = given.op === '+' ? v : -v
        return delta === a.delta
      }
      // multiplicative: must match operator and value exactly
      return given.op === a.op && v === a.value
    }

    case 'blanks': {
      // given: array of raw strings/numbers in slot order
      const want = step.answer.blanks
      if (!Array.isArray(given) || given.length !== want.length) return false
      return want.every((w, i) => toInt(given[i]) === w)
    }

    case 'choice':
      // given: option id string
      return given === step.answer.value

    case 'number':
      // given: raw string/number
      return toInt(given) === step.answer.value

    default:
      return false
  }
}

/** A short, human-readable form of the expected answer (for the result screen
 *  and the tutorial "show me"). */
export function answerText(step) {
  const glyph = { '+': '+', '-': '−', '*': '×', '/': '÷' }
  switch (step.type) {
    case 'op-builder': {
      const a = step.answer
      if (a.kind === 'additive') {
        return a.delta < 0 ? `− ${Math.abs(a.delta)}` : `+ ${a.delta}`
      }
      return `${glyph[a.op]} ${a.value}`
    }
    case 'blanks':
      return step.answer.blanks.join(', ')
    case 'choice': {
      const opt = step.options.find((o) => o.id === step.answer.value)
      return opt ? opt.label : step.answer.value
    }
    case 'number':
      return `${(step.prefix || '').trim()} ${step.answer.value}`.trim()
    default:
      return ''
  }
}
