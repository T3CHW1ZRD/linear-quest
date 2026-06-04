// ---------------------------------------------------------------------------
// Module A — Equation Mechanics. Drilling the mental-math moves that solving
// any linear equation is built from, then chaining them. Every problem here is
// a two-step equation  a·x + b = c  with a guaranteed integer solution x0.
// ---------------------------------------------------------------------------
import { term, eq } from './math.js'
import { rng, eqCtx } from './generators.js'

// pick a clean two-step equation: a·x + b = c, where x = x0 (integer)
function pickEquation(r) {
  const a = r.int(2, 9)
  const x0 = r.intNonZero(-7, 7)
  const b = r.intNonZero(-12, 12)
  const c = a * x0 + b
  return { a, b, c, x0, d: a * x0 } // d = c - b = the RHS after isolating
}

// "Subtract 10" / "Add 4" depending on the sign of b (the constant shown).
const moveText = (b) => (b > 0 ? `Subtract ${b}` : `Add ${Math.abs(b)}`)

// ---- the individual moves, reused by the micro-drills and the full solve ----
function stepIsolate({ a, b, c }) {
  return {
    kind: 'isolate-op',
    type: 'op-builder',
    prompt: 'What do we do to BOTH sides to get the x-term alone?',
    context: eqCtx(eq([term(a, 'x'), term(b)], [term(c)])),
    ops: ['+', '-'],
    answer: { kind: 'additive', delta: -b },
    hint: 'Move the lone number. Subtract it from both sides (or add it, if it’s negative).',
    explain: `${moveText(b)} from both sides to cancel the ${b > 0 ? '+' : '−'}${Math.abs(b)}.`,
  }
}

function stepEquationAfter({ a, b, c, d }) {
  return {
    kind: 'equation-after',
    type: 'blanks',
    prompt: `${moveText(b)} from both sides. What’s left?`,
    context: eqCtx(eq([term(a, 'x'), term(b)], [term(c)])),
    template: { parts: [{ blank: 0, suffix: 'x' }, { text: '=' }, { blank: 1 }] },
    answer: { blanks: [a, d] },
    hint: 'The x-term keeps its coefficient. The right side becomes c − (the number you moved).',
    explain: `${a}x = ${c} ${b > 0 ? '−' : '+'} ${Math.abs(b)} = ${a}x = ${d}.`,
  }
}

function stepSolveOp({ a, d }) {
  return {
    kind: 'solve-op',
    type: 'op-builder',
    prompt: 'x still isn’t alone. What’s the last move?',
    context: eqCtx(eq([term(a, 'x')], [term(d)])),
    ops: ['*', '/'],
    answer: { kind: 'mult', op: '/', value: a },
    hint: 'Undo the multiplication: divide both sides by the coefficient of x.',
    explain: `Divide both sides by ${a}.`,
  }
}

function stepSolveValue({ a, d, x0 }) {
  return {
    kind: 'solve-value',
    type: 'number',
    prompt: 'Finish it — what is x?',
    context: eqCtx(eq([term(a, 'x')], [term(d)])),
    prefix: 'x =',
    answer: { value: x0 },
    hint: `Divide: ${d} ÷ ${a}.`,
    explain: `x = ${d} ÷ ${a} = ${x0}.`,
  }
}

// ---- concepts ---------------------------------------------------------------
const A1 = {
  id: 'A1',
  title: 'Move It Over',
  blurb: 'What do we do to both sides?',
  icon: 'MoveHorizontal',
  generate(r = rng) {
    const p = pickEquation(r)
    return {
      conceptId: 'A1',
      given: [eq([term(p.a, 'x'), term(p.b)], [term(p.c)])],
      steps: [stepIsolate(p)],
      solution: { x: p.x0 },
    }
  },
}

const A2 = {
  id: 'A2',
  title: 'What’s Left',
  blurb: 'Write the equation after the move.',
  icon: 'Equal',
  generate(r = rng) {
    const p = pickEquation(r)
    return {
      conceptId: 'A2',
      given: [eq([term(p.a, 'x'), term(p.b)], [term(p.c)])],
      steps: [stepEquationAfter(p)],
      solution: { x: p.x0 },
    }
  },
}

const A3 = {
  id: 'A3',
  title: 'Last Move',
  blurb: 'Isolate x with one operation.',
  icon: 'Divide',
  generate(r = rng) {
    const a = r.int(2, 9)
    const x0 = r.intNonZero(-9, 9)
    const p = { a, x0, d: a * x0 }
    return {
      conceptId: 'A3',
      given: [eq([term(a, 'x')], [term(p.d)])],
      steps: [stepSolveOp(p)],
      solution: { x: x0 },
    }
  },
}

const A4 = {
  id: 'A4',
  title: 'Name It',
  blurb: 'a·x = d → x = ?',
  icon: 'Hash',
  generate(r = rng) {
    const a = r.int(2, 9)
    const x0 = r.intNonZero(-9, 9)
    const p = { a, x0, d: a * x0 }
    return {
      conceptId: 'A4',
      given: [eq([term(a, 'x')], [term(p.d)])],
      steps: [stepSolveValue(p)],
      solution: { x: x0 },
    }
  },
}

const A5 = {
  id: 'A5',
  title: 'Full Solve',
  blurb: 'Solve a two-step equation, move by move.',
  icon: 'Trophy',
  generate(r = rng) {
    const p = pickEquation(r)
    return {
      conceptId: 'A5',
      given: [eq([term(p.a, 'x'), term(p.b)], [term(p.c)])],
      steps: [stepIsolate(p), stepEquationAfter(p), stepSolveOp(p), stepSolveValue(p)],
      solution: { x: p.x0 },
    }
  },
}

export const moduleA = {
  id: 'A',
  title: 'Equation Mechanics',
  blurb: 'The mental-math moves behind every equation.',
  icon: 'Calculator',
  accent: '#38bdf8',
  concepts: [A1, A2, A3, A4, A5],
}
