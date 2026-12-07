import { useEffect, useState } from 'react'
import { filmMusic } from '../lib/filmMusic'

/** The one switch for the films' music, shown over both films. */
export function SoundChip({ onTurnOn }: { onTurnOn?: () => void }) {
  const [on, setOn] = useState(filmMusic.on)
  useEffect(() => filmMusic.subscribe(setOn), [])
  return (
    <button type="button" className="chip" aria-pressed={on} onClick={() => { const v = !filmMusic.on; filmMusic.setOn(v); if (v) onTurnOn?.() }}>
      <span className={`eq${on ? ' is-on' : ''}`} aria-hidden="true"><i /><i /><i /></span>
      {on ? 'Sound on' : 'Sound off'}
    </button>
  )
}
