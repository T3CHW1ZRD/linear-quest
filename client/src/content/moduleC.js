// ---------------------------------------------------------------------------
// Module C — Elimination (5 concepts). Always eliminate x: scale each equation
// so the x-coefficients match, then add or subtract. Add-vs-subtract is forced
// to a 50/50 mix. Integer solutions (x0, y0).
// ---------------------------------------------------------------------------
import { term, eq, lcm } from './math.js'
import { toInt } from './steps.js'
import { rng, sysCtx, eqCtx } from './generators.js'

function computeElim({ a1, b1, a2, b2, c1, c2 }) {
  const L = lcm(Math.abs(a1), Math.abs(a2))
  const k1 = L / Math.abs(a1)
  const k2 = L / Math.abs(a2)
  const signsEqual = Math.sign(a1) === Math.sign(a2)
  const op = signsEqual ? 'subtract' : 'add'
  const coefY = signsEqual ? k1 * b1 - k2 * b2 : k1 * b1 + k2 * b2
  const rhsY = signsEqual ? k1 * c1 - k2 * c2 : k1 * c1 + k2 * c2
  return { L, k1, k2, signsEqual, op, coefY, rhsY }
}

function pickSystem(r) {
  let x0, y0, a1, b1, a2, b2, c1, c2, e
  do {
    x0 = r.intNonZero(-5, 5)
    y0 = r.intNonZero(-5, 5)
    a1 = r.int(2, 5) * r.sign()
    const wantAdd = r.coin() // force a 50/50 add/subtract mix
    a2 = r.int(2, 5) * (wantAdd ? -Math.sign(a1) : Math.sign(a1))
    b1 = r.intNonZero(-5, 5)
    b2 = r.intNonZero(-5, 5)
    c1 = a1 * x0 + b1 * y0
    c2 = a2 * x0 + b2 * y0
    e = computeElim({ a1, b1, a2, b2, c1, c2 })
  } while (e.coefY === 0)
  return { x0, y0, a1, b1, a2, b2, c1, c2, ...e }
}

const eq1 = ({ a1, b1, c1 }) => eq([term(a1, 'x'), term(b1, 'y')], [term(c1)])
const eq2 = ({ a2, b2, c2 }) => eq([term(a2, 'x'), term(b2, 'y')], [term(c2)])
const scaled1 = (s) => eq([term(s.k1 * s.a1, 'x'), term(s.k1 * s.b1, 'y')], [term(s.k1 * s.c1)])
const scaled2 = (s) => eq([term(s.k2 * s.a2, 'x'), term(s.k2 * s.b2, 'y')], [term(s.k2 * s.c2)])
const scaledCtx = (s) => sysCtx([scaled1(s), scaled2(s)], [`①×${s.k1}`, `②×${s.k2}`])

// ===== step builders ========================================================
function stepMultipliers(s) {
  return {
    kind: 'elim-multipliers',
    type: 'blanks',
    prompt: 'To eliminate x, what do we multiply each equation by? (Smallest whole numbers.)',
    context: sysCtx([eq1(s), eq2(s)], ['①', '②']),
    template: { parts: [{ text: '① ×' }, { blank: 0 }, { text: '② ×' }, { blank: 1 }] },
    answer: { blanks: [s.k1, s.k2] },
    accept: (given) => {
      if (!Array.isArray(given) || given.length !== 2) return false
      const u = toInt(given[0])
      const v = toInt(given[1])
      if (!Number.isInteger(u) || !Number.isInteger(v) || u < 1 || v < 1) return false
      return u * Math.abs(s.a1) === v * Math.abs(s.a2)
    },
    hint: 'Bring both x-coefficients up to their lowest common multiple.',
    explain: `① × ${s.k1} and ② × ${s.k2} both make the x-coefficient ±${s.L}.`,
  }
}

function stepAddSub(s) {
  return {
    kind: 'elim-addsub',
    type: 'choice',
    prompt: 'The x-terms now match in size. Add or subtract the equations to cancel x?',
    context: scaledCtx(s),
    options: [
      { id: 'add', label: 'Add' },
      { id: 'subtract', label: 'Subtract' },
    ],
    answer: { value: s.op },
    hint: 'Same sign on the x-terms → subtract. Opposite signs → add.',
    explain: s.signsEqual ? 'Same sign → subtract to cancel x.' : 'Opposite signs → add to cancel x.',
  }
}

function stepCombine(s) {
  const opWord = s.op === 'add' ? 'Add the two equations' : 'Subtract ② from ①'
  return {
    kind: 'elim-combine',
    type: 'blanks',
    prompt: `${opWord} so x cancels. What equation is left?`,
    context: scaledCtx(s),
    template: { parts: [{ blank: 0, suffix: 'y' }, { text: '=' }, { blank: 1 }] },
    answer: { blanks: [s.coefY, s.rhsY] },
    hint: 'Combine the y-terms, and combine the numbers on the right.',
    explain: `${s.coefY}y = ${s.rhsY}.`,
  }
}

function stepSolveY(s) {
  return {
    kind: 'solve-y',
    type: 'number',
    prompt: 'x is gone — solve the result for y.',
    context: eqCtx(eq([term(s.coefY, 'y')], [term(s.rhsY)])),
    prefix: 'y =',
    answer: { value: s.y0 },
    hint: `Divide: ${s.rhsY} ÷ ${s.coefY}.`,
    explain: `y = ${s.rhsY} ÷ ${s.coefY} = ${s.y0}.`,
  }
}

function stepBackSubX(s) {
  return {
    kind: 'back-substitute',
    type: 'number',
    prompt: `y = ${s.y0}. Put it into ① to find x.`,
    context: eqCtx(eq1(s)),
    prefix: 'x =',
    answer: { value: s.x0 },
    hint: `Substitute y = ${s.y0} into ① and solve for x.`,
    explain: `x = ${s.x0}.`,
  }
}

// ===== concepts =============================================================
const C1 = {
  id: 'C1',
  title: 'Multipliers',
  blurb: 'What do we multiply each equation by?',
  icon: 'X',
  generate(r = rng) {
    const s = pickSystem(r)
    return { conceptId: 'C1', given: [eq1(s), eq2(s)], steps: [stepMultipliers(s)], solution: { x: s.x0, y: s.y0 } }
  },
}

const C2 = {
  id: 'C2',
  title: 'Add or Subtract',
  blurb: 'Once x-terms match — add or subtract?',
  icon: 'ArrowUpDown',
  generate(r = rng) {
    const s = pickSystem(r)
    return { conceptId: 'C2', given: [eq1(s), eq2(s)], steps: [stepAddSub(s)], solution: { x: s.x0, y: s.y0 } }
  },
}

const C3 = {
  id: 'C3',
  title: 'Combine',
  blurb: 'Cancel x and write what’s left.',
  icon: 'Combine',
  generate(r = rng) {
    const s = pickSystem(r)
    return { conceptId: 'C3', given: [eq1(s), eq2(s)], steps: [stepCombine(s)], solution: { x: s.x0, y: s.y0 } }
  },
}

const C4 = {
  id: 'C4',
  title: 'Line Them Up',
  blurb: 'Multipliers, then add or subtract.',
  icon: 'AlignVerticalJustifyCenter',
  generate(r = rng) {
    const s = pickSystem(r)
    return { conceptId: 'C4', given: [eq1(s), eq2(s)], steps: [stepMultipliers(s), stepAddSub(s)], solution: { x: s.x0, y: s.y0 } }
  },
}

const C5 = {
  id: 'C5',
  title: 'Full Elimination',
  blurb: 'Two equations → find x and y.',
  icon: 'Trophy',
  generate(r = rng) {
    const s = pickSystem(r)
    return {
      conceptId: 'C5',
      given: [eq1(s), eq2(s)],
      steps: [stepMultipliers(s), stepAddSub(s), stepSolveY(s), stepBackSubX(s)],
      solution: { x: s.x0, y: s.y0 },
    }
  },
}

export const moduleC = {
  id: 'C',
  title: 'Elimination',
  blurb: 'Cancel a variable by adding equations.',
  icon: 'AlignVerticalJustifyCenter',
  accent: '#fb7185',
  concepts: [C1, C2, C3, C4, C5],
}
