// Timer calibration helper.
//   1. Play several UNTIMED Tutorial rounds across the skills (every step is logged).
//   2. Run:  node server/src/calibrate.mjs
//   3. Paste the suggested KIND_SECONDS into client/src/game/modes.js.
// "base" uses the 25th-percentile solve time (fast but repeatable). With the
// current multipliers that makes Hard ≈ base, Medium ≈ 2×, Easy ≈ 3×.
import { db } from './db.js'

const rows = db
  .prepare(`SELECT step_kind AS kind, time_ms AS t
            FROM attempts WHERE correct = 1 AND step_kind IS NOT NULL`)
  .all()

if (rows.length === 0) {
  console.log('No correct attempts logged yet. Play some Tutorial rounds first.')
  process.exit(0)
}

const byKind = {}
for (const r of rows) (byKind[r.kind] ??= []).push(r.t)

const pct = (arr, p) => {
  const s = [...arr].sort((a, b) => a - b)
  return s[Math.max(0, Math.floor((s.length - 1) * p))]
}

console.log('\nstep kind              n     min    p25    med  -> base(s)')
console.log('─'.repeat(60))
const suggestion = {}
for (const [kind, arr] of Object.entries(byKind).sort((a, b) => pct(b[1], 0.5) - pct(a[1], 0.5))) {
  const base = Math.max(3, Math.round(pct(arr, 0.25) / 1000))
  suggestion[kind] = base
  console.log(
    kind.padEnd(20),
    String(arr.length).padStart(3),
    `${(Math.min(...arr) / 1000).toFixed(1)}s`.padStart(6),
    `${(pct(arr, 0.25) / 1000).toFixed(1)}s`.padStart(6),
    `${(pct(arr, 0.5) / 1000).toFixed(1)}s`.padStart(6),
    '  ->',
    `${base}s`,
  )
}

console.log('\nPaste into KIND_SECONDS in client/src/game/modes.js:\n')
console.log(JSON.stringify(suggestion, null, 2))
