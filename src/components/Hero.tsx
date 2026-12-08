/**
 * Opening film, tap to play. The page opens on the film's last frame with the headline over it, and nothing of
 * the film is downloaded until it is asked for. Play film runs it from the start: the headline steps aside and
 * returns on the second big hit of the music, as the camera settles head-on.
 */
import { useEffect, useRef, useState } from 'react'
import { INTRO, MUSIC } from '../config/media'
import { filmMusic } from '../lib/filmMusic'
import { SoundChip } from './SoundChip'

const REVEAL_AT = 10.1 // seconds, on the second big hit of the music; or three-quarters of a shorter film

export function Hero({ go }: { go: (id: string) => void }) {
  const video = useRef<HTMLVideoElement>(null)
  const [tall, setTall] = useState(() => window.matchMedia('(max-aspect-ratio: 1/1)').matches)
  // idle: the still; loading: asked for, waiting for data
  const [state, setState] = useState<'idle' | 'loading' | 'playing' | 'paused'>('idle')
  const [intro, setIntro] = useState(false) // the headline steps aside until REVEAL_AT
  const src = tall ? INTRO.tall : INTRO.wide

  const play = () => {
    const v = video.current!
    delete v.dataset.resume
    // the film is cut to the music: pressing Play is the gesture that lets the sound start with it
    filmMusic.setOn(true)
    if (v.readyState) v.currentTime = 0
    setIntro(true)
    setState('loading')
    v.play().catch(() => { setIntro(false); setState('idle') })
  }
  const playRef = useRef(play)
  playRef.current = play

  useEffect(() => {
    const v = video.current!
    const at = () => Math.min(REVEAL_AT, (v.duration || 12) * 0.75)
    const onTime = () => { if (v.currentTime >= at()) setIntro(false) }
    const onPlaying = () => setState('playing')
    const onEnd = () => { setIntro(false); setState('idle') } // the last frame stays: it is the still
    const onError = () => { setIntro(false); setState('idle') }
    v.addEventListener('timeupdate', onTime)
    v.addEventListener('playing', onPlaying)
    v.addEventListener('ended', onEnd)
    v.addEventListener('error', onError)
    // pause when offscreen or hidden, and carry on when back, if it was playing
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting || document.hidden) { if (!v.paused) { v.pause(); v.dataset.resume = '1' } }
      else if (v.dataset.resume) { delete v.dataset.resume; v.play().catch(() => {}) }
    }, { threshold: 0.2 })
    io.observe(v)
    const replay = () => playRef.current()
    window.addEventListener('m4:replay', replay)
    return () => {
      io.disconnect(); window.removeEventListener('m4:replay', replay)
      v.removeEventListener('timeupdate', onTime); v.removeEventListener('playing', onPlaying)
      v.removeEventListener('ended', onEnd); v.removeEventListener('error', onError)
    }
  }, [])

  const toggle = () => {
    const v = video.current!
    if (state === 'idle') return play()
    if (v.paused) { v.play().catch(() => {}); setState('playing') }
    else { v.pause(); setState('paused') }
  }
  const skip = () => {
    const v = video.current!
    if (v.duration) v.currentTime = Math.min(REVEAL_AT, v.duration * 0.75)
    setIntro(false)
  }
  // a rotated tablet or resized window gets the crop for its new shape; a running film is left alone
  useEffect(() => {
    const m = window.matchMedia('(max-aspect-ratio: 1/1)')
    const on = () => setTall(m.matches)
    m.addEventListener('change', on)
    return () => m.removeEventListener('change', on)
  }, [])
  useEffect(() => {
    const v = video.current!
    if (v.paused) { v.load(); setState('idle') } // back to the new crop's still
  }, [tall])

  // music locked to the film; turning it on starts the film if it is not running
  useEffect(() => filmMusic.attach(video.current!, MUSIC.intro), [])
  const soundOn = () => { if (state === 'idle') play() }

  const label = { idle: 'Play film with sound', loading: 'Loading film…', playing: 'Pause film', paused: 'Play film' }[state]

  return (
    <section id="top" className={`hero${intro ? ' is-intro' : ''}`} aria-labelledby="h-top">
      <video
        ref={video} className="hero__video" muted playsInline preload="none" poster={src.poster}
        aria-label="Opening film: close-ups of a black M4 Competition coupé, ending head-on at dusk by the sea"
      >
        {src.webm && <source src={src.webm} type="video/webm" />}
        <source src={src.mp4} type="video/mp4" />
      </video>
      <div className="hero__shade" aria-hidden="true" />

      <div className="hero__copy" inert={intro}>
        <h1 id="h-top" tabIndex={-1}>Engineered<br />to thrill.</h1>
        <p className="hero__sub">M4 Competition xDrive Coupé. Uncompromising performance.</p>
        <div className="hero__ctas">
          <button type="button" className="btn btn--solid magnetic" onClick={() => go('machine')}>Explore the M4</button>
          <button type="button" className="btn magnetic" onClick={() => go('configurator')}>Configure yours</button>
        </div>
      </div>

      <div className="hero__controls">
        {intro && <button type="button" className="chip" onClick={skip}>Skip intro</button>}
        <button type="button" className={`chip${state === 'idle' ? ' chip--play' : ''}`} onClick={toggle} aria-busy={state === 'loading'}>
          {state === 'idle' && <i className="chip__play" aria-hidden="true" />}{label}
        </button>
        {state !== 'idle' && <SoundChip onTurnOn={soundOn} />}
      </div>
      <a className="scroll-cue" inert={intro} href="#form" onClick={(e) => { e.preventDefault(); go('machine') }}>
        <span>Scroll</span><i aria-hidden="true" />
      </a>
    </section>
  )
}
