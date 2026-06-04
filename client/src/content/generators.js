// ---------------------------------------------------------------------------
// Random-number helpers for the problem generators. Optionally seedable so the
// test suite can generate deterministic problems (mulberry32).
// ---------------------------------------------------------------------------

export function makeRng(seed) {
  let next
  if (seed === undefined) {
    next = () => Math.random()
  } else {
    let s = seed >>> 0
    next = () => {
      s = (s + 0x6d2b79f5) | 0
      let t = Math.imul(s ^ (s >>> 15), 1 | s)
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296
    }
  }
  return {
    random: next,
    int: (min, max) => Math.floor(next() * (max - min + 1)) + min,
    pick: (arr) => arr[Math.floor(next() * arr.length)],
    coin: () => next() < 0.5,
    sign: () => (next() < 0.5 ? -1 : 1),
    intNonZero: (min, max) => {
      let v = 0
      do {
        v = Math.floor(next() * (max - min + 1)) + min
      } while (v === 0)
      return v
    },
  }
}

// Default shared instance (uses Math.random) for live play.
export const rng = makeRng()

// Display-context helpers used by every step.
export const eqCtx = (e) => ({ type: 'equation', eq: e })
export const sysCtx = (eqs, labels) => ({ type: 'system', eqs, labels })
