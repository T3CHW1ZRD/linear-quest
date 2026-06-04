// ---------------------------------------------------------------------------
// Medals. The medal you earn on a problem is decided by the DIFFICULTY you
// clear it on — not by stars. Tutorial = Rookie, Easy = Bronze, Medium = Silver,
// Hard = Gold. You need Silver (clear on Medium) to unlock the next skill, and
// Gold (Hard) counts as mastered.
// ---------------------------------------------------------------------------
export const MEDALS = {
  rookie: { key: 'rookie', rank: 0, name: 'Rookie', color: '#93a3c9' },
  bronze: { key: 'bronze', rank: 1, name: 'Bronze', color: '#d08b53' },
  silver: { key: 'silver', rank: 2, name: 'Silver', color: '#c8d2e4' },
  gold: { key: 'gold', rank: 3, name: 'Gold', color: '#fbbf24' },
}

export const MODE_MEDAL = { tutorial: 'rookie', easy: 'bronze', medium: 'silver', hard: 'gold' }

export const SILVER_RANK = MEDALS.silver.rank // unlock threshold
export const GOLD_RANK = MEDALS.gold.rank // mastery threshold

export const medalForWin = (mode) => MEDALS[MODE_MEDAL[mode]] || MEDALS.rookie
export const medalByRank = (rank) =>
  rank == null || rank < 0 ? null : Object.values(MEDALS).find((m) => m.rank === rank) || null
