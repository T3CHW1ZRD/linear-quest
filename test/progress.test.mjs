// Proves the unlock fix: clearing a concept to Silver (Medium) unlocks the next
// concept purely from CLIENT-SIDE progress — no server required. Run: node test/progress.test.mjs
import { applySession, emptyProgress } from '../client/src/game/localProgress.js'
import { conceptUnlocked } from '../client/src/game/progressLogic.js'
import { medalForWin } from '../client/src/game/medals.js'

let fails = 0
const ok = (cond, msg) => {
  if (cond) console.log('  ✓ ' + msg)
  else { fails++; console.error('  ✗ ' + msg) }
}

const win = (conceptId, mode) => ({
  conceptId, mode, outcome: 'win',
  xp: 20, totalMs: 5000, medalRank: medalForWin(mode).rank,
})

let p = emptyProgress()

// A1 starts unlocked, A2 locked
ok(conceptUnlocked('A1', p), 'A1 is unlocked from the start')
ok(!conceptUnlocked('A2', p), 'A2 is locked before clearing A1')

// Clearing A1 on Tutorial (Rookie) and Easy (Bronze) must NOT unlock A2
p = applySession(p, win('A1', 'tutorial'))
p = applySession(p, win('A1', 'easy'))
ok(!conceptUnlocked('A2', p), 'A2 still locked after Tutorial + Easy clears (Bronze < Silver)')

// Clearing A1 on Medium (Silver) unlocks A2
p = applySession(p, win('A1', 'medium'))
ok(conceptUnlocked('A2', p), 'A2 UNLOCKS after clearing A1 on Medium (Silver)')
ok(p.concepts.A1.bestMedal === 2, `A1 bestMedal is Silver (got ${p.concepts.A1.bestMedal})`)

// Hard win raises to Gold, doesn't break anything
p = applySession(p, win('A1', 'hard'))
ok(p.concepts.A1.bestMedal === 3, 'A1 bestMedal rises to Gold after Hard')
ok(p.totals.xp === 80, `XP accumulates across sessions (got ${p.totals.xp})`)

// B1 (first concept of module B) requires A5 cleared to Silver, so still locked
ok(!conceptUnlocked('B1', p), 'B1 locked until module A finished to Silver')

console.log(fails ? `\n❌ ${fails} failed` : '\n✅ progression logic verified')
process.exit(fails ? 1 : 0)
