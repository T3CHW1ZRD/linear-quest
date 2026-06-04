import { useEffect, useRef, useState } from 'react'

// Per-step countdown. Resets whenever `resetKey` changes (i.e. each new step).
// durationMs === Infinity → counts up only (Tutorial), never expires.
export function useTimer({ durationMs, running, resetKey, onExpire }) {
  const [elapsed, setElapsed] = useState(0)
  const startRef = useRef(0)
  const firedRef = useRef(false)
  const expireRef = useRef(onExpire)
  expireRef.current = onExpire

  // reset for a new step
  useEffect(() => {
    startRef.current = performance.now()
    firedRef.current = false
    setElapsed(0)
  }, [resetKey])

  useEffect(() => {
    if (!running) return
    let raf
    const tick = () => {
      const e = performance.now() - startRef.current
      setElapsed(e)
      if (durationMs !== Infinity && !firedRef.current && e >= durationMs) {
        firedRef.current = true
        expireRef.current?.()
        return
      }
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [running, durationMs, resetKey])

  const remaining = durationMs === Infinity ? Infinity : Math.max(0, durationMs - elapsed)
  const fraction = durationMs === Infinity ? 1 : Math.max(0, Math.min(1, remaining / durationMs))
  return { elapsed, remaining, fraction }
}
