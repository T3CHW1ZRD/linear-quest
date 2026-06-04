// Unlock + mastery rules, shared by the skill map and the result screen.
import { CONCEPTS, CONCEPT_ORDER } from '../content/index.js'
import { SILVER_RANK, GOLD_RANK } from './medals.js'

// Best medal rank a player has earned on a concept (-1 = never cleared).
export const bestMedalRank = (progress, id) => {
  const v = progress?.concepts?.[id]?.bestMedal
  return v == null ? -1 : v
}

// A concept is open if it has no prerequisite, or the prerequisite has been
// cleared to at least Silver (i.e. beaten on Medium or Hard).
export function conceptUnlocked(id, progress) {
  const c = CONCEPTS[id]
  if (!c?.prereq) return true
  return bestMedalRank(progress, c.prereq) >= SILVER_RANK
}

export const conceptMastered = (id, progress) => bestMedalRank(progress, id) >= GOLD_RANK

// The next concept after `id` in the global order, or null.
export function nextConceptId(id) {
  const i = CONCEPT_ORDER.indexOf(id)
  return i >= 0 && i + 1 < CONCEPT_ORDER.length ? CONCEPT_ORDER[i + 1] : null
}

// First concept that is unlocked but not yet cleared to Silver — the player's
// current goal (or null if everything is at least Silver).
export function nextGoalConcept(progress) {
  return (
    CONCEPT_ORDER.find(
      (id) => conceptUnlocked(id, progress) && bestMedalRank(progress, id) < SILVER_RANK,
    ) || null
  )
}
