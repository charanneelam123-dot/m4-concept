import { useEffect, useRef, useState } from 'react'
import { engine } from '../lib/engineSynth'
import { Gauge, setGauge } from './Performance'
import { SPECS } from '../config/specs'
import { ENGINE_AUDIO } from '../config/media'

export function EngineSound() {
  const tacho = useRef<HTMLDivElement>(null)
  const [running, setRunning] = useState(engine.running)
  const [volume, setVolume] = useState(70)

  useEffect(() => {
    setGauge(tacho.current!, 8000, 0)
    return engine.subscribe((rpm, on) => {
      if (tacho.current) setGauge(tacho.current, 8000, rpm)
      setRunning(on)
    })
  }, [])
  useEffect(() => () => engine.stop(), [])

  const toggle = async () => { if (engine.running) engine.stop(); else await engine.start() }

  // hold to keep revving: each recorded blip is followed by the next while the button (or R) is held
  const held = useRef<number | null>(null)
  const revOn = () => { if (!engine.running || held.current) return; engine.rev(); held.current = window.setInterval(() => engine.rev(), 1500) }
  const revOff = () => { if (held.current) { clearInterval(held.current); held.current = null } }
  useEffect(() => {
    const typing = (e: KeyboardEvent) => (e.target as HTMLElement).closest('input, textarea, select')
    const down = (e: KeyboardEvent) => { if ((e.key === 'r' || e.key === 'R') && !e.repeat && !typing(e) && engine.running) revOn() }
    const up = (e: KeyboardEvent) => { if (e.key === 'r' || e.key === 'R') revOff() }
    document.addEventListener('keydown', down)
    document.addEventListener('keyup', up)
    return () => { document.removeEventListener('keydown', down); document.removeEventListener('keyup', up); revOff() }
  }, [])
  useEffect(() => { if (!running) revOff() }, [running])

  return (
    <section id="engine" className="engine" aria-labelledby="h-engine">
      <div className="engine__copy">
        <h2 id="h-engine" className="display">Six cylinders.<br />One voice.</h2>
        <p className="lede">{SPECS.engine}. Press start, then hold Rev, or the R key.</p>
        <div className="engine__controls">
          <button type="button" className={`start${running ? ' is-on' : ''}`} onClick={toggle} onPointerEnter={engine.preload} onFocus={engine.preload} aria-pressed={running}>
            <span>Engine</span><b>{running ? 'Stop' : 'Start'}</b>
          </button>
          <button type="button" className="btn magnetic rev" disabled={!running} aria-describedby="rev-hint"
            onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); revOn() }} onPointerUp={revOff} onPointerCancel={revOff} onLostPointerCapture={revOff}
            onKeyDown={(e) => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) { e.preventDefault(); revOn() } }}
            onKeyUp={(e) => { if (e.key === ' ' || e.key === 'Enter') revOff() }}>Hold to rev</button>
          <label className="volume">
            <span>Volume</span>
            <input type="range" min={0} max={100} value={volume} onChange={(e) => { const v = Number(e.target.value); setVolume(v); engine.setVolume(v / 100) }} />
          </label>
        </div>
        <p id="rev-hint" className="engine__hint" aria-live="polite">{running ? 'Hold Rev, or the R key, to keep the revs up.' : 'Start the engine first, then rev it.'}</p>
        <p className="source">Recorded from a real M4 by <a href={ENGINE_AUDIO.url}>{ENGINE_AUDIO.by}</a> (Freesound, via Pixabay). The tachometer follows the recording.</p>
      </div>
      <div ref={tacho} className="engine__tacho">
        <Gauge id="engine-rpm" max={8000} major={1000} redFrom={7200} unit="rpm" label="Live tachometer, in sync with the engine sound" />
      </div>
    </section>
  )
}
