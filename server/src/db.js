import Database from 'better-sqlite3'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'
import { mkdirSync } from 'node:fs'

const __dirname = dirname(fileURLToPath(import.meta.url))
// Point LQ_DATA_DIR at a persistent disk when hosting; defaults to server/data.
const dataDir = process.env.LQ_DATA_DIR || join(__dirname, '..', 'data')
mkdirSync(dataDir, { recursive: true })

export const db = new Database(join(dataDir, 'linearquest.db'))
db.pragma('journal_mode = WAL')

db.exec(`
  CREATE TABLE IF NOT EXISTS students (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    name       TEXT NOT NULL UNIQUE,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS sessions (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    student_id INTEGER NOT NULL REFERENCES students(id),
    concept_id TEXT NOT NULL,
    mode       TEXT NOT NULL,
    outcome    TEXT NOT NULL,           -- 'win' | 'loss'
    total_ms   INTEGER NOT NULL,
    score      INTEGER NOT NULL DEFAULT 0,
    xp         INTEGER NOT NULL DEFAULT 0,
    medal      INTEGER NOT NULL DEFAULT 0,   -- 0=Rookie 1=Bronze 2=Silver 3=Gold
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS attempts (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    session_id  INTEGER NOT NULL REFERENCES sessions(id),
    student_id  INTEGER NOT NULL,
    concept_id  TEXT NOT NULL,
    step_index  INTEGER NOT NULL,
    step_type   TEXT NOT NULL,          -- widget kind: op-builder | blanks | choice | number
    step_kind   TEXT,                   -- pedagogical label: isolate | equation-after | ...
    prompt      TEXT,
    expected    TEXT,
    given       TEXT,
    correct     INTEGER NOT NULL,       -- 0/1
    timed_out   INTEGER NOT NULL,       -- 0/1
    hints_used  INTEGER NOT NULL DEFAULT 0,
    time_ms     INTEGER NOT NULL,
    created_at  TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE INDEX IF NOT EXISTS idx_sessions_student ON sessions(student_id);
  CREATE INDEX IF NOT EXISTS idx_attempts_student ON attempts(student_id);
  CREATE INDEX IF NOT EXISTS idx_attempts_session ON attempts(session_id);
`)

// ---- prepared statements ----------------------------------------------------
const stmts = {
  insertStudent: db.prepare('INSERT INTO students (name) VALUES (?)'),
  getStudentByName: db.prepare('SELECT * FROM students WHERE name = ?'),
  getStudentById: db.prepare('SELECT * FROM students WHERE id = ?'),
  listStudents: db.prepare('SELECT * FROM students ORDER BY created_at DESC'),
  insertSession: db.prepare(`
    INSERT INTO sessions (student_id, concept_id, mode, outcome, total_ms, score, xp, medal)
    VALUES (@student_id, @concept_id, @mode, @outcome, @total_ms, @score, @xp, @medal)
  `),
  insertAttempt: db.prepare(`
    INSERT INTO attempts
      (session_id, student_id, concept_id, step_index, step_type, step_kind,
       prompt, expected, given, correct, timed_out, hints_used, time_ms)
    VALUES
      (@session_id, @student_id, @concept_id, @step_index, @step_type, @step_kind,
       @prompt, @expected, @given, @correct, @timed_out, @hints_used, @time_ms)
  `),
}

export function getOrCreateStudent(name) {
  const clean = String(name || '').trim().slice(0, 40)
  if (!clean) throw new Error('name required')
  let row = stmts.getStudentByName.get(clean)
  if (!row) {
    const info = stmts.insertStudent.run(clean)
    row = stmts.getStudentById.get(info.lastInsertRowid)
  }
  return row
}

export const listStudents = () => stmts.listStudents.all()
export const getStudent = (id) => stmts.getStudentById.get(id)

// Insert a finished problem (session + all its step attempts) atomically.
export const saveSession = db.transaction((payload) => {
  const info = stmts.insertSession.run({
    student_id: payload.studentId,
    concept_id: payload.conceptId,
    mode: payload.mode,
    outcome: payload.outcome,
    total_ms: payload.totalMs | 0,
    score: payload.score | 0,
    xp: payload.xp | 0,
    medal: payload.medal | 0,
  })
  const sessionId = info.lastInsertRowid
  for (let i = 0; i < payload.attempts.length; i++) {
    const a = payload.attempts[i]
    stmts.insertAttempt.run({
      session_id: sessionId,
      student_id: payload.studentId,
      concept_id: payload.conceptId,
      step_index: i,
      step_type: a.stepType || '',
      step_kind: a.stepKind || null,
      prompt: a.prompt || null,
      expected: a.expected != null ? String(a.expected) : null,
      given: a.given != null ? String(a.given) : null,
      correct: a.correct ? 1 : 0,
      timed_out: a.timedOut ? 1 : 0,
      hints_used: a.hintsUsed | 0,
      time_ms: a.timeMs | 0,
    })
  }
  return sessionId
})

// ---- analytics queries ------------------------------------------------------
export function getProgress(studentId) {
  const totals = db.prepare(`
    SELECT
      COALESCE(SUM(xp), 0)                              AS xp,
      COUNT(*)                                          AS sessions,
      COALESCE(SUM(CASE WHEN outcome='win' THEN 1 END), 0) AS wins
    FROM sessions WHERE student_id = ?
  `).get(studentId)

  const concepts = db.prepare(`
    SELECT
      concept_id                                                   AS conceptId,
      COUNT(*)                                                     AS plays,
      SUM(CASE WHEN outcome='win' THEN 1 ELSE 0 END)               AS wins,
      MAX(CASE WHEN outcome='win' THEN medal END)                  AS bestMedal,
      MIN(CASE WHEN outcome='win' THEN total_ms END)               AS bestTimeMs,
      CAST(AVG(CASE WHEN outcome='win' THEN total_ms END) AS INTEGER) AS avgTimeMs
    FROM sessions WHERE student_id = ?
    GROUP BY concept_id
  `).all(studentId)

  const byConcept = {}
  for (const c of concepts) byConcept[c.conceptId] = c
  return { totals, concepts: byConcept }
}

export function getDashboard(studentId) {
  const totals = db.prepare(`
    SELECT
      COUNT(*)                                                        AS plays,
      COALESCE(SUM(CASE WHEN outcome='win' THEN 1 ELSE 0 END), 0)     AS wins,
      COALESCE(SUM(xp), 0)                                            AS xp,
      CAST(AVG(CASE WHEN outcome='win' THEN total_ms END) AS INTEGER) AS avgWinMs
    FROM sessions WHERE student_id = ?
  `).get(studentId)

  const byConcept = db.prepare(`
    SELECT concept_id AS conceptId,
           COUNT(*) AS plays,
           SUM(CASE WHEN outcome='win' THEN 1 ELSE 0 END) AS wins,
           CAST(AVG(CASE WHEN outcome='win' THEN total_ms END) AS INTEGER) AS avgTimeMs,
           MAX(CASE WHEN outcome='win' THEN medal END) AS bestMedal
    FROM sessions WHERE student_id = ?
    GROUP BY concept_id
  `).all(studentId)

  // Where does he stall? avg time + accuracy per pedagogical step kind.
  const byStepKind = db.prepare(`
    SELECT COALESCE(step_kind, step_type) AS stepKind,
           COUNT(*) AS attempts,
           CAST(AVG(time_ms) AS INTEGER) AS avgMs,
           ROUND(100.0 * SUM(correct) / COUNT(*), 0) AS accuracy,
           SUM(timed_out) AS timeouts
    FROM attempts WHERE student_id = ?
    GROUP BY COALESCE(step_kind, step_type)
    ORDER BY avgMs DESC
  `).all(studentId)

  const history = db.prepare(`
    SELECT date(created_at) AS day,
           COUNT(*) AS plays,
           CAST(AVG(CASE WHEN outcome='win' THEN total_ms END) AS INTEGER) AS avgTimeMs,
           SUM(xp) AS xp
    FROM sessions WHERE student_id = ?
    GROUP BY date(created_at)
    ORDER BY day ASC
    LIMIT 60
  `).all(studentId)

  const recent = db.prepare(`
    SELECT id, concept_id AS conceptId, mode, outcome, total_ms AS totalMs,
           medal, xp, created_at AS createdAt
    FROM sessions WHERE student_id = ?
    ORDER BY id DESC LIMIT 15
  `).all(studentId)

  return { totals, byConcept, byStepKind, history, recent }
}
