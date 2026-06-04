import express from 'express'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'
import { existsSync } from 'node:fs'
import {
  getOrCreateStudent, listStudents, getStudent,
  saveSession, getProgress, getDashboard,
} from './db.js'

const __dirname = dirname(fileURLToPath(import.meta.url))
const app = express()
app.use(express.json({ limit: '256kb' }))

// CORS — allow the static (GitHub Pages) game to call this server cross-origin.
// Set CORS_ORIGIN to your Pages origin to lock it down; defaults to '*'.
const CORS_ORIGIN = process.env.CORS_ORIGIN || '*'
app.use((req, res, next) => {
  res.set('Access-Control-Allow-Origin', CORS_ORIGIN)
  res.set('Vary', 'Origin')
  res.set('Access-Control-Allow-Headers', 'Content-Type, x-lq-key')
  res.set('Access-Control-Allow-Methods', 'GET, POST, OPTIONS')
  if (req.method === 'OPTIONS') return res.sendStatus(204)
  next()
})

// Optional shared key required on writes (set LQ_WRITE_KEY on the server and
// VITE_WRITE_KEY in the client build). Note: a client build can't truly hide a
// key — this just stops casual/bot writes, which is plenty for this use.
const WRITE_KEY = process.env.LQ_WRITE_KEY || ''
const requireKey = (req, res, next) => {
  if (WRITE_KEY && req.get('x-lq-key') !== WRITE_KEY) return res.status(401).json({ error: 'unauthorized' })
  next()
}

const api = express.Router()

api.get('/health', (_req, res) => res.json({ ok: true }))

api.get('/students', (_req, res) => res.json(listStudents()))

api.post('/students', requireKey, (req, res) => {
  try {
    res.json(getOrCreateStudent(req.body?.name))
  } catch (e) {
    res.status(400).json({ error: e.message })
  }
})

api.get('/students/:id/progress', (req, res) => {
  const s = getStudent(Number(req.params.id))
  if (!s) return res.status(404).json({ error: 'not found' })
  res.json(getProgress(s.id))
})

api.get('/students/:id/dashboard', (req, res) => {
  const s = getStudent(Number(req.params.id))
  if (!s) return res.status(404).json({ error: 'not found' })
  res.json(getDashboard(s.id))
})

// Save one finished problem (session + every step attempt) in a single write.
api.post('/sessions', requireKey, (req, res) => {
  const b = req.body || {}
  if (!b.studentId || !b.conceptId || !b.mode || !Array.isArray(b.attempts)) {
    return res.status(400).json({ error: 'studentId, conceptId, mode, attempts required' })
  }
  try {
    const sessionId = saveSession(b)
    res.json({ sessionId, progress: getProgress(b.studentId) })
  } catch (e) {
    res.status(400).json({ error: e.message })
  }
})

app.use('/api', api)

// Serve the built client in production (single-deploy: API + static on one port).
const clientDist = join(__dirname, '..', '..', 'client', 'dist')
if (existsSync(clientDist)) {
  app.use(express.static(clientDist))
  app.get('*', (_req, res) => res.sendFile(join(clientDist, 'index.html')))
}

const PORT = process.env.PORT || 3001
app.listen(PORT, () => {
  console.log(`Linear Quest server on http://localhost:${PORT}`)
  if (!existsSync(clientDist)) {
    console.log('(client not built yet — run the Vite dev server, or `npm run build`)')
  }
})
