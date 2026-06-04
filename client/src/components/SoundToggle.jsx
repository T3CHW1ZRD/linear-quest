import { useState } from 'react'
import { Volume2, VolumeX } from 'lucide-react'
import { isSoundOn, setSoundOn } from '../game/sfx.js'

export default function SoundToggle() {
  const [on, setOn] = useState(isSoundOn())
  return (
    <button
      className="btn ghost icon"
      title={on ? 'Mute' : 'Unmute'}
      onClick={() => {
        const v = !on
        setOn(v)
        setSoundOn(v)
      }}
    >
      {on ? <Volume2 size={18} /> : <VolumeX size={18} />}
    </button>
  )
}
