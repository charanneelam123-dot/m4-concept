import { useEffect, useRef, useState } from 'react'
import { gsap, useGSAP } from '../lib/motion'
import { FINALE, MUSIC } from '../config/media'
import { filmMusic } from '../lib/filmMusic'
import { SoundChip } from './SoundChip'
import { savedBuild } from './Configurator'

/** Closing film. It only loads when the section is near, and only plays while visible. */
export function Finale({ reduced, go }: { reduced: boolean; go: (id: string) => void }) {
  const root = useRef<HTMLElement>(null)
  const video = useRef<HTMLVideoElement>(null)
  const [near, setNear] = useState(false)
  const [tall, setTall] = useState(() => window.matchMedia('(max-aspect-ratio: 1/1)').matches)
  useEffect(() => {
    const m = window.matchMedia('(max-aspect-ratio: 1/1)')
    const on = () => setTall(m.matches)
    m.addEventListener('change', on)
    return () => m.removeEventListener('change', on)
  }, [])
  const src = tall ? FINALE.tall : FINALE.wide
  // the ending names the car the visitor built, if they saved one
  const [build, setBuild] = useState(savedBuild)
  useEffect(() => {
    const on = () => setBuild(savedBuild())
    window.addEventListener('m4:saved', on)
    return () => window.removeEventListener('m4:saved', on)
  }, [])

  useEffect(() => {
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) setNear(true)
      const v = video.current
      if (!v) return
      if (e.isIntersecting && !reduced) v.play().catch(() => {})
      else v.pause()
    }, { rootMargin: '300px 0px' })
    io.observe(root.current!)
    return () => io.disconnect()
  }, [reduced])

  // sources are added late, so the browser has to be told to pick one up
  useEffect(() => {
    const v = video.current
    if (!near || !v) return
    v.load()
    if (!reduced) v.play().catch(() => {})
  }, [near, reduced, tall])

  // the closing film loops one phrase of the music, in step
  useEffect(() => filmMusic.attach(video.current!, MUSIC.finale), [])

  useGSAP(() => {
    if (reduced) return
    gsap.from('[data-fin]', { opacity: 0, y: 50, duration: 1.3, stagger: 0.12, ease: 'expo.out', scrollTrigger: { trigger: root.current, start: 'top 55%', once: true } })
    gsap.fromTo('.finale__video', { scale: 1.15 }, { scale: 1, ease: 'none', scrollTrigger: { trigger: root.current, start: 'top bottom', end: 'bottom bottom', scrub: true } })
  }, { scope: root, dependencies: [reduced] })

  return (
    <section id="finale" ref={root} className="finale" aria-labelledby="h-finale">
      <video ref={video} className="finale__video" muted playsInline loop preload="none" poster={src.poster} aria-hidden="true">
        {near && src.webm && <source src={src.webm} type="video/webm" />}
        {near && <source src={src.mp4} type="video/mp4" />}
      </video>
      <div className="finale__shade" aria-hidden="true" />
      <div className="finale__copy">
        <h2 id="h-finale" className="display display--xl" data-fin>The road<br />is yours.</h2>
        {build && (
          <p className="finale__build" data-fin>
            <i style={{ background: build.swatch }} aria-hidden="true" />
            Your M4: {build.paint}, {build.wheel.toLowerCase()} wheels. <strong>{build.total}</strong>
          </p>
        )}
        <div className="hero__ctas" data-fin>
          <button type="button" className="btn btn--solid magnetic" onClick={() => go('configurator')}>{build ? 'Open your build' : 'Spec yours'}</button>
          <button type="button" className="btn magnetic" onClick={() => { go('top'); window.dispatchEvent(new Event('m4:replay')) }}>Watch the film again</button>
        </div>
      </div>
      <div className="hero__controls"><SoundChip /></div>
    </section>
  )
}
