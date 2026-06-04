# Linear Quest

A gamified, timed, **step-by-step** trainer for solving linear equations and
systems — built for a Grade 10 student working through the first unit
(substitution & elimination, Ontario MPM2D / Analytic Geometry).

Instead of asking for a whole answer, it breaks every problem into the small
mental moves underneath it, **times each move**, and **logs everything** so you
can see exactly where he's slow. Problems are generated endlessly with clean
integer answers.

---

## What's in it

**Three skill modules, broken into micro-steps:**

| Module | Skill | The steps it drills |
| --- | --- | --- |
| **A · Equation Mechanics** | Solve `a·x + b = c` | what do we do to both sides → equation after → last operation → solve |
| **B · Substitution** | `x = m·y + k` into a system | substitute & simplify → solve → back-substitute → full problem |
| **C · Elimination** | Cancel a variable | multipliers → add or subtract → solve → back-substitute → full problem |

**Four time modes** (the math is the same — only the clock changes):

- **Tutorial** — no timer, hints + "show me", can't lose. Learn the moves.
- **Easy / Medium / Hard** — a per-step countdown. If the clock runs out, you lose the round.
- Beating the *Hard* time earns gold even on Easy, so **speed is always rewarded**.

**Game feel:** XP & levels, streak combos, 1–3 stars per problem, a skill map
that unlocks as you go, sound, confetti, and a result screen showing your time
on each individual step.

**Answers are structured, not typed algebra** — you tap an operator, fill numbered
blanks (`▢x = ▢`), pick add-vs-subtract, or enter one number. Works great with a
keyboard (type, Enter to check) or by touch on a phone.

---

## Run it

Requires **Node 20+**.

```bash
npm install            # installs client + server (one step, npm workspaces)

# Development (hot reload): client on http://localhost:5173, API on 3001
npm run dev

# Production: build the client, then serve everything on one port
npm run build
npm start              # http://localhost:3001  (set PORT to change)
```

`npm test` runs the content-engine assertions (verifies every generated problem
has a clean integer solution and that answers grade correctly).

---

## Hosting

Progress is stored in the player's browser, so there are two ways to host:

### Tier 1 — static only (no server, free)
The game fully works as static files; each device just keeps its own progress
(you lose only the cross-device tutor dashboard).

1. `npm run build`
2. Drop the contents of `client/dist/` on any static host — Netlify, Vercel,
   Cloudflare Pages, GitHub Pages. Done.

### Tier 2 — full (Node server + dashboard)
One small Node process serves the API *and* the built front-end on a single
port, so it runs on a cheap VPS or any Node PaaS (Render, Railway, Fly.io).

Build/start commands:
- **Build:** `npm install && npm run build`
- **Start:** `npm start`  (the host provides `PORT`; the app reads it)
- **Health check:** `/api/health`

**Example — Render:** push the repo to GitHub → New *Web Service* → set the build
and start commands above → add a **Persistent Disk** and set `LQ_DATA_DIR` to the
disk's mount path (e.g. `/data`). That's it.

**Example — VPS:** `git clone`, `npm install && npm run build`, then run
`npm start` under `pm2` or a systemd service so it restarts on reboot.

### Data
A single SQLite file lives at `server/data/linearquest.db` (or `$LQ_DATA_DIR`).
On a PaaS with an ephemeral filesystem, set **`LQ_DATA_DIR`** to a mounted
**persistent disk** so it survives restarts/redeploys.
- **Back up:** copy the `.db` file. **Reset:** delete `*.db*` — recreated empty on start.

---

## For the tutor

Open the **dashboard** (chart icon, top-right of the skill map):

- **Win rate**, **average solve time**, total XP.
- **"Where the time goes"** — average time per *step type*, longest first. This
  is the useful bit: it tells you whether he's stalling on, say, *equation after*
  or *back-substitute*, not just "he's slow at math". Bars turn red below 70%
  accuracy.
- **By skill** and **recent rounds**.

Every step of every round is stored, so the numbers get more useful the more he plays.

---

## Project layout

```
linear-quest/
  client/                 React + Vite front-end
    src/
      content/            problem generators + step model (pure JS, the "brain")
      game/               modes/timer, scoring, sound
      components/         math renderer, input widgets, timer ring, ...
      screens/            ProfileSelect, SkillMap, ModeSelect, Play, Result, Dashboard
  server/                 Express + better-sqlite3 (API + serves built client)
    src/db.js             schema + analytics queries
    src/index.js          routes
  test/content.test.mjs   content-engine assertions  (npm test)
```

### Adding problems

Each concept lives in `client/src/content/moduleA|B|C.js` as a `generate(rng)`
that returns `{ steps, given, solution }`. Add a concept to a module's
`concepts` array and it shows up on the skill map automatically. Re-run
`npm test` to confirm it generates clean, gradeable problems.
