// Content-engine assertions. Run with: npm test
// Verifies, across many generated problems, that (1) the answer each generator
// claims is correct actually passes checkStep, (2) a perturbed answer fails,
// and (3) the stated solution genuinely satisfies the ground-truth equations.
import { checkStep } from '../client/src/content/steps.js'
import { evalExpr } from '../client/src/content/math.js'
import { makeRng } from '../client/src/content/generators.js'
import { moduleA } from '../client/src/content/moduleA.js'
import { moduleB } from '../client/src/content/moduleB.js'
import { moduleC } from '../client/src/content/moduleC.js'

let checks = 0
let failures = 0
function assert(cond, msg) {
  checks++
  if (!cond) {
    failures++
    console.error('  ✗ ' + msg)
  }
}

// The answer the generator believes is correct, in widget-input form.
function intended(step) {
  switch (step.type) {
    case 'op-builder':
      return step.answer.kind === 'additive'
        ? { op: step.answer.delta < 0 ? '-' : '+', value: Math.abs(step.answer.delta) }
        : { op: step.answer.op, value: step.answer.value }
    case 'blanks':
      return step.answer.blanks.slice()
    case 'choice':
      return step.answer.value
    case 'number':
      return step.answer.value
  }
}

// A deliberately wrong answer of the same shape.
function wrong(step) {
  switch (step.type) {
    case 'op-builder':
      return step.answer.kind === 'additive'
        ? { op: step.answer.delta < 0 ? '-' : '+', value: Math.abs(step.answer.delta) + 1 }
        : { op: step.answer.op, value: step.answer.value + 1 }
    case 'blanks': {
      const b = step.answer.blanks.slice()
      b[0] += 1
      return b
    }
    case 'choice':
      return step.answer.value + '__nope'
    case 'number':
      return step.answer.value + 1
  }
}

const ITER = 250
const modules = [moduleA, moduleB, moduleC]

for (const mod of modules) {
  for (const concept of mod.concepts) {
    for (let i = 0; i < ITER; i++) {
      const r = makeRng(i * 7919 + concept.id.charCodeAt(1) * 31 + mod.id.charCodeAt(0))
      const p = concept.generate(r)
      const label = `${concept.id} #${i}`

      // (1) + (2): every step accepts the intended answer and rejects a wrong one
      p.steps.forEach((step, si) => {
        assert(checkStep(step, intended(step)), `${label} step ${si} (${step.kind}) should ACCEPT intended answer`)
        assert(!checkStep(step, wrong(step)), `${label} step ${si} (${step.kind}) should REJECT wrong answer`)
      })

      // additive op-builder: "subtract 10" and "add -10" must be equivalent
      p.steps
        .filter((s) => s.type === 'op-builder' && s.answer.kind === 'additive')
        .forEach((s) => {
          const alt = { op: s.answer.delta < 0 ? '+' : '-', value: -Math.abs(s.answer.delta) }
          assert(checkStep(s, alt), `${label} additive step should accept the equivalent +/- form`)
        })

      // (3): the claimed solution satisfies every ground-truth equation
      assert(Array.isArray(p.given) && p.given.length > 0, `${label} must carry given equations`)
      ;(p.given || []).forEach((ge, gi) => {
        const L = evalExpr(ge.left, p.solution)
        const R = evalExpr(ge.right, p.solution)
        assert(L === R, `${label} given[${gi}] not satisfied by solution (${L} != ${R})`)
      })

      // solution values must be integers (clean answers only)
      Object.entries(p.solution).forEach(([k, v]) =>
        assert(Number.isInteger(v), `${label} solution ${k}=${v} must be an integer`),
      )
    }
  }
}

const total = modules.reduce((n, m) => n + m.concepts.length, 0)
console.log(`\nRan ${checks} assertions across ${total} concepts × ${ITER} problems each.`)
if (failures) {
  console.error(`\n❌ ${failures} assertion(s) FAILED`)
  process.exit(1)
} else {
  console.log('✅ all content assertions passed')
}
