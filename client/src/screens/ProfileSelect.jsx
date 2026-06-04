import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import { UserPlus, Play } from 'lucide-react'
import { api } from '../api.js'

export default function ProfileSelect({ onPick }) {
  const [students, setStudents] = useState([])
  const [name, setName] = useState('')
  const [busy, setBusy] = useState(false)
  const [note, setNote] = useState('')

  useEffect(() => {
    api.listStudents().then(setStudents).catch(() => setNote('offline'))
  }, [])

  const create = async () => {
    const n = name.trim()
    if (!n || busy) return
    setBusy(true)
    try {
      onPick(await api.createStudent(n))
    } catch {
      onPick({ id: null, name: n }) // offline: progress still tracked locally; id retried later
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="screen" style={{ maxWidth: 460, display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
      <motion.div initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} className="center" style={{ marginBottom: 28 }}>
        <div className="brand" style={{ fontSize: 30, justifyContent: 'center' }}>
          <span className="dot" /> Linear Quest
        </div>
        <div className="sub" style={{ marginTop: 8 }}>Solve linear equations, one move at a time.</div>
      </motion.div>

      <motion.div className="card pad" initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.08 }}>
        <div className="h2" style={{ marginBottom: 14 }}>Who's playing?</div>

        {students.length > 0 && (
          <div className="col gap-s" style={{ marginBottom: 16 }}>
            {students.map((s) => (
              <button key={s.id} className="btn" style={{ justifyContent: 'space-between' }} onClick={() => onPick(s)}>
                <span>{s.name}</span>
                <Play size={16} />
              </button>
            ))}
          </div>
        )}

        <div className="row gap-s">
          <input
            className="slot"
            style={{ flex: 1, width: 'auto', textAlign: 'left', paddingInline: 14, fontSize: 18 }}
            placeholder="New player name"
            value={name}
            maxLength={40}
            onChange={(e) => setName(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && create()}
          />
          <button className="btn primary" disabled={!name.trim() || busy} onClick={create}>
            <UserPlus size={18} /> Start
          </button>
        </div>
        {note === 'offline' && (
          <div className="sub" style={{ marginTop: 12 }}>Server not detected — you can still play; progress just won't be saved.</div>
        )}
      </motion.div>
    </div>
  )
}
