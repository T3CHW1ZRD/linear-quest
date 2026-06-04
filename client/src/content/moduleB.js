// ---------------------------------------------------------------------------
// Module B — Substitution (5 concepts). Mirrors the real practice set: isolate
// a variable, substitute it into the other equation, simplify, solve, then
// back-substitute. Every system has an integer solution (x0, y0).
// ---------------------------------------------------------------------------
import { term, eq } from './math.js'
import { rng, eqCtx, sysCtx } from './generators.js'

// ===== shared: a system already solved for x (x = m·y + k) ==================
function pickPreIsolated(r) {
  let x0, y0, m, k, p, q, rhs, A, C
  do {
    x0 = r.intNonZero(-6, 6)
    y0 = r.intNonZero(-6, 6)
    m = r.intNonZero(-3, 3)
    k = x0 - m * y0
    p = r.intNonZero(-4, 4)
    q = r.intNonZero(-4, 4)
    rhs = p * x0 + q * y0
    A = p * m + q
    C = rhs - p * k
  } while (A === 0)
  return { x0, y0, m, k, p, q, rhs, A, C }
}
const isoEqX = ({ m, k }) => eq([term(1, 'x')], [term(m, 'y'), term(k)]) // x = m·y + k
const mainEq = ({ p, q, rhs }) => eq([term(p, 'x'), term(q, 'y')], [term(rhs)])
const fmtIso = ({ m, k }) => {
  const my = m === 1 ? 'y' : m === -1 ? '−y' : `${m}y`
  return k === 0 ? my : `${my} ${k > 0 ? '+' : '−'} ${Math.abs(k)}`
}

// ===== reusable step builders ===============================================
// isolate a coefficient-1 variable: which = the var being isolated, suffix = the other
function stepIsolate({ which, suffix, coef, constv, eqn, context, fromLabel }) {
  const sign = constv >= 0 ? '+' : '−'
  const coefBody = coef === 1 ? '' : coef === -1 ? '−' : `${coef}`
  return {
    kind: 'isolate-var',
    type: 'blanks',
    prompt: `Rearrange ${fromLabel} to get ${which} by itself.`,
    context: context || eqCtx(eqn),
    template: { parts: [{ text: `${which} =` }, { blank: 0, suffix }, { text: sign }, { blank: 1 }] },
    answer: { blanks: [coef, Math.abs(constv)] },
    hint: `Move the ${suffix}-term and the number across — the term you move flips its sign.`,
    explain: `${which} = ${coefBody}${suffix} ${sign} ${Math.abs(constv)}.`,
  }
}

function stepSimplify({ varName, A, C, context, intoLabel }) {
  return {
    kind: 'substitute-simplify',
    type: 'blanks',
    prompt: `Substitute into ${intoLabel} and simplify down to just ${varName}.`,
    context,
    template: { parts: [{ blank: 0, suffix: varName }, { text: '=' }, { blank: 1 }] },
    answer: { blanks: [A, C] },
    hint: 'Replace the variable, expand, collect like terms, then move the number.',
    explain: `You get ${A}${varName} = ${C}.`,
  }
}

function stepSolveReduced({ varName, coef, rhs, value }) {
  return {
    kind: 'solve-y',
    type: 'number',
    prompt: `Solve that for ${varName}.`,
    context: eqCtx(eq([term(coef, varName)], [term(rhs)])),
    prefix: `${varName} =`,
    answer: { value },
    hint: `Divide: ${rhs} ÷ ${coef}.`,
    explain: `${varName} = ${rhs} ÷ ${coef} = ${value}.`,
  }
}

function stepBackSub({ varName, value, intoEq, context, otherVar, otherVal }) {
  return {
    kind: 'back-substitute',
    type: 'number',
    prompt: `Now put ${otherVar} = ${otherVal} back in to find ${varName}.`,
    context: context || eqCtx(intoEq),
    prefix: `${varName} =`,
    answer: { value },
    hint: `Substitute ${otherVar} = ${otherVal} and work out ${varName}.`,
    explain: `${varName} = ${value}.`,
  }
}

// ===== B1 — isolate a variable ==============================================
function pickIsolate(r) {
  const x0 = r.intNonZero(-7, 7)
  const y0 = r.intNonZero(-7, 7)
  if (r.coin()) {
    const a = r.intNonZero(-5, 5) // a·x + y = c → y = −a·x + c
    const c = a * x0 + y0
    return { which: 'y', suffix: 'x', coef: -a, constv: c, x0, y0, eqn: eq([term(a, 'x'), term(1, 'y')], [term(c)]) }
  }
  const b = r.intNonZero(-5, 5) // x + b·y = c → x = −b·y + c
  const c = x0 + b * y0
  return { which: 'x', suffix: 'y', coef: -b, constv: c, x0, y0, eqn: eq([term(1, 'x'), term(b, 'y')], [term(c)]) }
}

const B1 = {
  id: 'B1',
  title: 'Get One Alone',
  blurb: 'Rearrange an equation to isolate a variable.',
  icon: 'CornerDownLeft',
  generate(r = rng) {
    const p = pickIsolate(r)
    return {
      conceptId: 'B1',
      given: [p.eqn],
      steps: [stepIsolate({ ...p, fromLabel: 'this' })],
      solution: { x: p.x0, y: p.y0 },
    }
  },
}

// ===== B2 — plug a pre-isolated equation in & simplify ======================
const B2 = {
  id: 'B2',
  title: 'Plug It In',
  blurb: 'Substitute and simplify to one variable.',
  icon: 'Replace',
  generate(r = rng) {
    const s = pickPreIsolated(r)
    return {
      conceptId: 'B2',
      given: [isoEqX(s), mainEq(s)],
      steps: [stepSimplify({ varName: 'y', A: s.A, C: s.C, intoLabel: '②', context: sysCtx([isoEqX(s), mainEq(s)], ['①', '②']) })],
      solution: { x: s.x0, y: s.y0 },
    }
  },
}

// ===== B3 — back-substitute =================================================
const B3 = {
  id: 'B3',
  title: 'Back-Substitute',
  blurb: 'Know one variable — find the other.',
  icon: 'Undo2',
  generate(r = rng) {
    const y0 = r.intNonZero(-7, 7)
    const m = r.intNonZero(-3, 3)
    const k = r.intNonZero(-9, 9)
    const x0 = m * y0 + k
    return {
      conceptId: 'B3',
      given: [isoEqX({ m, k }), eq([term(1, 'y')], [term(y0)])],
      steps: [stepBackSub({ varName: 'x', value: x0, intoEq: isoEqX({ m, k }), otherVar: 'y', otherVal: y0 })],
      solution: { x: x0, y: y0 },
    }
  },
}

// ===== B4 — full substitution (one equation pre-isolated) ===================
const B4 = {
  id: 'B4',
  title: 'Full Substitution',
  blurb: 'Pre-solved system → find x and y.',
  icon: 'Trophy',
  generate(r = rng) {
    const s = pickPreIsolated(r)
    const sys = sysCtx([isoEqX(s), mainEq(s)], ['①', '②'])
    return {
      conceptId: 'B4',
      given: [isoEqX(s), mainEq(s)],
      steps: [
        stepSimplify({ varName: 'y', A: s.A, C: s.C, intoLabel: '②', context: sys }),
        stepSolveReduced({ varName: 'y', coef: s.A, rhs: s.C, value: s.y0 }),
        stepBackSub({ varName: 'x', value: s.x0, intoEq: isoEqX(s), otherVar: 'y', otherVal: s.y0 }),
      ],
      solution: { x: s.x0, y: s.y0 },
    }
  },
}

// ===== B5 — full substitution, isolate first ================================
function pickFullPlus(r) {
  let x0, y0, a, c1, p, q, c2, A, C
  do {
    x0 = r.intNonZero(-6, 6)
    y0 = r.intNonZero(-6, 6)
    a = r.intNonZero(-5, 5) // ①: a·x + y = c1   (y has coefficient 1)
    c1 = a * x0 + y0
    p = r.intNonZero(-4, 4)
    q = r.intNonZero(-4, 4)
    c2 = p * x0 + q * y0 // ②: p·x + q·y = c2
    A = p - q * a // after y = −a·x + c1 goes into ②
    C = c2 - q * c1
  } while (A === 0)
  return { x0, y0, a, c1, p, q, c2, A, C }
}

const B5 = {
  id: 'B5',
  title: 'Full Substitution +',
  blurb: 'Isolate first, then solve the whole system.',
  icon: 'Crown',
  generate(r = rng) {
    const s = pickFullPlus(r)
    const eq1 = eq([term(s.a, 'x'), term(1, 'y')], [term(s.c1)])
    const eq2 = eq([term(s.p, 'x'), term(s.q, 'y')], [term(s.c2)])
    const sys = sysCtx([eq1, eq2], ['①', '②'])
    const isoY = eq([term(1, 'y')], [term(-s.a, 'x'), term(s.c1)]) // y = −a·x + c1
    return {
      conceptId: 'B5',
      given: [eq1, eq2],
      steps: [
        stepIsolate({ which: 'y', suffix: 'x', coef: -s.a, constv: s.c1, eqn: eq1, context: sys, fromLabel: '①' }),
        stepSimplify({ varName: 'x', A: s.A, C: s.C, intoLabel: '②', context: sysCtx([isoY, eq2], ['①ʹ', '②']) }),
        stepSolveReduced({ varName: 'x', coef: s.A, rhs: s.C, value: s.x0 }),
        stepBackSub({ varName: 'y', value: s.y0, intoEq: isoY, otherVar: 'x', otherVal: s.x0 }),
      ],
      solution: { x: s.x0, y: s.y0 },
    }
  },
}

export const moduleB = {
  id: 'B',
  title: 'Substitution',
  blurb: 'Swap one equation into the other.',
  icon: 'Replace',
  accent: '#a78bfa',
  concepts: [B1, B2, B3, B4, B5],
}
