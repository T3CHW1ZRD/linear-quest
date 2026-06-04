// ---------------------------------------------------------------------------
// Client-side progress is the SOURCE OF TRUTH for unlocking / medals / XP, so
// the game works instantly and fully offline. The server is a best-effort
// backup for the tutor dashboard. Progress is mirrored to localStorage per
// player so it survives reloads even with no backend.
// ---------------------------------------------------------------------------
export const emptyProgress = () => ({ totals: { xp: 0, sessions: 0, wins: 0 }, concepts: {} })

const keyFor = (student) => `lq.progress.${student?.name || 'anon'}`

export function loadProgressLocal(student) {
  try {
    const s = localStorage.getItem(keyFor(student))
    return s ? JSON.parse(s) : emptyProgress()
  } catch {
    return emptyProgress()
  }
}

export function saveProgressLocal(student, prog) {
  try {
    localStorage.setItem(keyFor(student), JSON.stringify(prog))
  } catch {
    /* ignore */
  }
}

// Fold a finished problem into a progress object (immutably).
export function applySession(prog, res) {
  const p = { totals: { ...(prog.totals || {}) }, concepts: { ...(prog.concepts || {}) } }
  p.totals.xp = (p.totals.xp || 0) + (res.xp || 0)
  p.totals.sessions = (p.totals.sessions || 0) + 1
  if (res.outcome === 'win') p.totals.wins = (p.totals.wins || 0) + 1

  const prev = p.concepts[res.conceptId] || { plays: 0, wins: 0, bestMedal: -1, bestTimeMs: null }
  const c = { ...prev }
  c.plays = (c.plays || 0) + 1
  if (res.outcome === 'win') {
    c.wins = (c.wins || 0) + 1
    c.bestMedal = Math.max(c.bestMedal ?? -1, res.medalRank ?? 0)
    c.bestTimeMs = c.bestTimeMs == null ? res.totalMs : Math.min(c.bestTimeMs, res.totalMs)
  }
  p.concepts[res.conceptId] = c
  return p
}
