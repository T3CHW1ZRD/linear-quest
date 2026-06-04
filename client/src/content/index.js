// ---------------------------------------------------------------------------
// Content registry: aggregates every module/concept, defines the skill-tree
// ordering and prerequisites, and exposes generateProblem(conceptId).
// ---------------------------------------------------------------------------
import { moduleA } from './moduleA.js'
import { moduleB } from './moduleB.js'
import { moduleC } from './moduleC.js'
import { checkStep, answerText } from './steps.js'
import { rng } from './generators.js'

export const MODULES = [moduleA, moduleB, moduleC]

// Flat lookup: conceptId -> concept (decorated with its module's info).
export const CONCEPTS = {}
MODULES.forEach((m, mi) => {
  m.concepts.forEach((c, ci) => {
    // Prerequisite: each concept after the first requires the one before it.
    const prevInModule = ci > 0 ? m.concepts[ci - 1].id : null
    const prevModuleLast =
      ci === 0 && mi > 0 ? MODULES[mi - 1].concepts.at(-1).id : null
    CONCEPTS[c.id] = {
      ...c,
      moduleId: m.id,
      moduleTitle: m.title,
      accent: m.accent,
      prereq: prevInModule || prevModuleLast || null,
    }
  })
})

export const CONCEPT_ORDER = MODULES.flatMap((m) => m.concepts.map((c) => c.id))

export function generateProblem(conceptId, r = rng) {
  const c = CONCEPTS[conceptId]
  if (!c) throw new Error('unknown concept ' + conceptId)
  const p = c.generate(r)
  p.conceptId = conceptId
  return p
}

export { checkStep, answerText }
