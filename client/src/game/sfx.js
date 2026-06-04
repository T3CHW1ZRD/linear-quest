// Tiny Web Audio sound engine — synthesized beeps, no asset files. Sounds only
// play after user gestures (answering), so the AudioContext is allowed to run.
let ctx
let enabled = (() => {
  try {
    return JSON.parse(localStorage.getItem('lq.sound') ?? 'true')
  } catch {
    return true
  }
})()

export const isSoundOn = () => enabled
export function setSoundOn(v) {
  enabled = v
  try {
    localStorage.setItem('lq.sound', JSON.stringify(v))
  } catch {
    /* ignore */
  }
}

function audio() {
  if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)()
  if (ctx.state === 'suspended') ctx.resume()
  return ctx
}

function tone(freq, dur, { type = 'sine', when = 0, gain = 0.07 } = {}) {
  const c = audio()
  const t = c.currentTime + when
  const o = c.createOscillator()
  const g = c.createGain()
  o.type = type
  o.frequency.value = freq
  g.gain.setValueAtTime(0.0001, t)
  g.gain.linearRampToValueAtTime(gain, t + 0.012)
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
  o.connect(g).connect(c.destination)
  o.start(t)
  o.stop(t + dur + 0.02)
}

export function play(name) {
  if (!enabled) return
  try {
    switch (name) {
      case 'correct':
        tone(660, 0.12)
        tone(988, 0.14, { when: 0.08 })
        break
      case 'wrong':
        tone(196, 0.18, { type: 'sawtooth', gain: 0.05 })
        break
      case 'win':
        ;[523, 659, 784, 1047].forEach((f, i) => tone(f, 0.18, { type: 'triangle', when: i * 0.09, gain: 0.08 }))
        break
      case 'lose':
        tone(330, 0.2, { type: 'sawtooth', gain: 0.06 })
        tone(155, 0.32, { type: 'sawtooth', when: 0.13, gain: 0.06 })
        break
      case 'select':
        tone(540, 0.05, { type: 'square', gain: 0.035 })
        break
      default:
        break
    }
  } catch {
    /* audio not available */
  }
}
