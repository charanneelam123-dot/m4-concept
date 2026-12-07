import { useEffect, useRef, useState } from 'react'
import { engine } from '../lib/engineSynth'
import { Gauge, setGauge } from './Performance'
import { SPECS } from '../config/specs'
import { ENGINE_AUDIO } from '../config/media'

export function EngineSound() {
  const tacho = useRef<HTMLDivElement>(null)
  const [running, setRunning] = useState(engine.running)
  const [muted, setMuted] = useState(false)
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

  return (
    <section id="engine" className="engine" aria-labelledby="h-engine">
      <div className="engine__copy">
        <p className="eyebrow">Engine</p>
        <h2 id="h-engine" className="display">Six cylinders.<br />One voice.</h2>
        <p className="lede">{SPECS.engine}. Press start, then rev it.</p>
        <div className="engine__controls">
          <button type="button" className={`start${running ? ' is-on' : ''}`} onClick={toggle} onPointerEnter={engine.preload} onFocus={engine.preload} aria-pressed={running}>
            <span>Engine</span><b>{running ? 'Stop' : 'Start'}</b>
          </button>
          <button type="button" className="btn magnetic" onClick={() => engine.rev()} disabled={!running}>Rev</button>
          <button type="button" className="btn" onClick={() => { engine.setMuted(!muted); setMuted(!muted) }} aria-pressed={muted}>
            {muted ? 'Unmute' : 'Mute'}
          </button>
          <label className="volume">
            <span>Volume</span>
            <input type="range" min={0} max={100} value={volume} onChange={(e) => { const v = Number(e.target.value); setVolume(v); engine.setVolume(v / 100) }} />
          </label>
        </div>
        <p className="source">Recorded from a real M4 by <a href={ENGINE_AUDIO.url}>{ENGINE_AUDIO.by}</a> (Freesound, via Pixabay). The tachometer follows the recording.</p>
      </div>
      <div ref={tacho} className="engine__tacho">
        <Gauge id="engine-rpm" max={8000} major={1000} redFrom={7200} unit="rpm" label="Live tachometer, in sync with the engine sound" />
      </div>
    </section>
  )
}
