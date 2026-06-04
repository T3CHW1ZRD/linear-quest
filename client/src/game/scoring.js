// ---------------------------------------------------------------------------
// Scoring: per-step XP (with speed + clean bonuses and a streak multiplier),
// a per-step speed tier (used for XP and the result bar colors), and levels.
// Medals/mastery live in medals.js + progressLogic.js.
// ---------------------------------------------------------------------------
import { goldThresholdMs, silverThresholdMs } from './modes.js'

export const XP = { perStep: 12, speedGold: 8, speedSilver: 4, clean: 3 }

// Harder modes are worth more total XP, so upgrading is rewarding.
export const MODE_XP = { tutorial: 0.5, easy: 1, medium: 1.4, hard: 1.9 }

// attempt: { correct, timeMs, wrongAttempts, hintsUsed, timedOut }
export function stepTier(step, a) {
  if (!a || a.timedOut || !a.correct) return 0
  const clean = a.wrongAttempts === 0 && a.hintsUsed === 0
  if (clean && a.timeMs <= goldThresholdMs(step)) return 3
  if (a.wrongAttempts === 0 && a.timeMs <= silverThresholdMs(step)) return 2
  return 1
}

export function stepXp(step, a, streakAtStep) {
  if (!a.correct) return 0
  let xp = XP.perStep
  const tier = stepTier(step, a)
  if (tier === 3) xp += XP.speedGold
  else if (tier === 2) xp += XP.speedSilver
  if (a.wrongAttempts === 0 && a.hintsUsed === 0) xp += XP.clean
  const mult = 1 + Math.min(streakAtStep, 10) * 0.1 // up to ×2 at a 10 streak
  return Math.round(xp * mult)
}

// Levels: total XP to reach level L is (L-1)^2 * 60.
export const levelFromXp = (xp) => Math.floor(Math.sqrt(Math.max(0, xp) / 60)) + 1
export function levelProgress(xp) {
  const level = levelFromXp(xp)
  const cur = (level - 1) ** 2 * 60
  const next = level ** 2 * 60
  return { level, into: xp - cur, span: next - cur, pct: (xp - cur) / (next - cur), next }
}
