import { motion } from 'framer-motion'

const COLORS = ['#fbbf24', '#34d399', '#38bdf8', '#a78bfa', '#fb7185', '#f8fafc']

// Lightweight one-shot confetti burst (no canvas, no deps beyond framer-motion).
export default function Confetti({ count = 44 }) {
  const pieces = Array.from({ length: count }, (_, i) => ({
    id: i,
    x: Math.random() * 100,
    color: COLORS[i % COLORS.length],
    delay: Math.random() * 0.25,
    dur: 1.6 + Math.random() * 1.3,
    rot: (Math.random() - 0.5) * 720,
    size: 6 + Math.random() * 7,
  }))
  return (
    <div style={{ position: 'fixed', inset: 0, overflow: 'hidden', pointerEvents: 'none', zIndex: 40 }}>
      {pieces.map((p) => (
        <motion.div
          key={p.id}
          initial={{ x: `${p.x}vw`, y: '-8vh', rotate: 0, opacity: 1 }}
          animate={{ y: '112vh', rotate: p.rot, opacity: [1, 1, 0.85, 0] }}
          transition={{ duration: p.dur, delay: p.delay, ease: 'easeIn' }}
          style={{ position: 'absolute', width: p.size, height: p.size * 0.45, background: p.color, borderRadius: 2 }}
        />
      ))}
    </div>
  )
}
