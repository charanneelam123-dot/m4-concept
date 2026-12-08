import { lazy, Suspense, useCallback, useEffect, useRef, useState, type ReactNode, type PointerEvent, type KeyboardEvent } from 'react'
import { gsap, ScrollTrigger, useGSAP } from '../lib/motion'
import { FailGuard, webgl } from './FailGuard'
import { CHAPTERS, PAINTS, POSES, VIEWS, rig, type Chapter, type PaintId, type ViewId } from './rig'

const loadStage = () => import('./Stage')
const draw = () => rig.draw()

/** Where each chapter comes to rest on the timeline, and the camera move that leads there. */
const REST: Record<Chapter, number> = { arrival: 0, form: 1.5, presence: 3.15, studio: 5.2, closing: 7.2 }
const MOVES: { to: Chapter; at: number; duration: number }[] = [
  { to: 'form', at: 0.05, duration: 1.25 },
  { to: 'presence', at: 1.85, duration: 1.1 },
  { to: 'studio', at: 3.5, duration: 1.5 },
  { to: 'closing', at: 5.75, duration: 1.1 },
]
const END = 7.2
/** Closest the free orbit may come: at this distance the lens clears the bodywork from every side. */
const SAFE_ZOOM = 0.72

const NOTES: { id: string; title: string; text: string; at: [number, number, number]; below?: boolean }[] = [
  { id: 'wheel', title: 'Wheels', text: 'Fine dark spokes, red calipers behind.', at: [0.93, 0.1, 1.56], below: true },
  { id: 'roof', title: 'Roofline', text: 'One long arc from windscreen to tail.', at: [0.5, 1.38, -0.1], below: true }, // hangs over the glass, clear of the headline
  { id: 'haunch', title: 'Rear haunch', text: 'The body swells out over the wheel.', at: [0.9, 0.93, -1.62] },
]

type Props = {
  reduced: boolean; mount: boolean; chapter: Chapter; onChapter: (c: Chapter) => void; goRef: React.RefObject<(c: Chapter) => void>
  paint: PaintId; setPaint: (p: PaintId) => void; onConfigure: () => void
}

export function Film({ reduced, mount, chapter, onChapter, goRef, paint, setPaint, onConfigure }: Props) {
  const root = useRef<HTMLDivElement>(null)
  const trigger = useRef<ScrollTrigger | null>(null)
  const [tall, setTall] = useState(() => window.matchMedia('(max-aspect-ratio: 1/1)').matches)
  const [status, setStatus] = useState<'loading' | 'ready' | 'failed'>(() => (webgl() ? 'loading' : 'failed'))
  const [attempt, setAttempt] = useState(0)
  const [Stage, setStage] = useState(() => lazy(loadStage))
  const [view, setView] = useState<ViewId | null>('front')
  const ready = useCallback(() => setStatus('ready'), [])
  const failed = useCallback(() => setStatus('failed'), [])

  useEffect(() => {
    const m = window.matchMedia('(max-aspect-ratio: 1/1)')
    const on = () => setTall(m.matches)
    m.addEventListener('change', on)
    return () => m.removeEventListener('change', on)
  }, [])

  // One timeline drives the camera and the type. Scrolling scrubs it.
  useGSAP(() => {
    const poses = POSES[tall ? 'tall' : 'wide']
    Object.assign(rig.pose, poses.arrival)
    rig.user.weight = 0
    const part = (c: Chapter) => gsap.utils.toArray<HTMLElement>(`[data-chapter="${c}"] [data-in]`, root.current)

    const tl = gsap.timeline({ paused: true, defaults: { ease: 'none' }, onUpdate: draw })
    for (const m of MOVES) tl.to(rig.pose, { ...poses[m.to], duration: m.duration, ease: 'sine.inOut' }, m.at)
    tl.to(rig.user, { weight: 1, duration: 0.3 }, 4.7).to(rig.user, { weight: 0, duration: 0.6, ease: 'sine.inOut' }, 5.75)
    CHAPTERS.forEach(({ id }, i) => {
      const items = part(id)
      if (items.length) tl.fromTo(items, { opacity: 0, y: 26 }, { opacity: 1, y: 0, duration: 0.28, stagger: 0.04, ease: 'power2.out', immediateRender: true }, REST[id] - 0.42)
      const next = MOVES[i]
      if (next && i > 0) tl.to(items, { opacity: 0, y: -22, duration: 0.2, ease: 'power1.in' }, next.at)
    })
    tl.set({}, {}, END)

    const nearest = (p: number): Chapter => {
      const t = p * END
      let c: Chapter = 'arrival'
      for (const m of MOVES) if (t > m.at + m.duration / 2) c = m.to
      return c
    }
    const st = ScrollTrigger.create({
      trigger: root.current,
      start: 'top top',
      end: 'bottom bottom',
      // reduced motion: no travel, the film cuts between its resting frames
      ...(reduced ? {} : { animation: tl, scrub: 0.5 }),
      onUpdate: (self) => {
        const c = nearest(self.progress)
        onChapter(c)
        if (reduced) tl.time(REST[c])
      },
      onRefresh: (self) => {
        const c = nearest(self.progress)
        onChapter(c)
        if (reduced) tl.time(REST[c])
        draw()
      },
    })
    trigger.current = st
    draw()
  }, { scope: root, dependencies: [tall, reduced], revertOnUpdate: true })

  // The studio lights come up, once, as the stage first scrolls into view.
  useGSAP(() => {
    if (status !== 'ready') return
    ScrollTrigger.refresh()
    const lit = () => { Object.assign(rig.intro, { light: 1, az: 0, pull: 1 }); draw() }
    if (reduced || root.current!.getBoundingClientRect().top < window.innerHeight * 0.3) { lit(); return }
    rig.intro.light = 0.06
    draw()
    gsap.timeline({ onUpdate: draw, scrollTrigger: { trigger: root.current, start: 'top 70%', once: true } })
      .to(rig.intro, { light: 1, duration: 1.2, ease: 'power2.inOut' }, 0)
      .to(rig.intro, { az: 0, pull: 1, duration: 1.6, ease: 'power3.out' }, 0)
  }, { dependencies: [status, reduced] })

  useEffect(() => { document.fonts?.ready.then(() => ScrollTrigger.refresh()) }, [])

  const go = useCallback((c: Chapter) => {
    const st = trigger.current
    if (!st) return
    if (c === 'arrival') { window.scrollTo({ top: 0, behavior: reduced ? 'instant' : 'smooth' }); return }
    window.scrollTo({ top: st.start + (REST[c] / END) * (st.end - st.start), behavior: reduced ? 'instant' : 'smooth' })
  }, [reduced])
  useEffect(() => { goRef.current = go }, [go, goRef])

  /* ---- appearance studio ---- */
  const orbit = useCallback((az: number, el: number, duration: number, extra: Partial<typeof rig.user> = {}) => {
    gsap.to(rig.user, { az, el, ...extra, duration: reduced ? 0 : duration, ease: 'power3.out', overwrite: 'auto', onUpdate: draw })
    draw()
  }, [reduced])
  const aim = useRef({ az: 0, el: 0 })
  const [zoom, setZoom] = useState(1)
  const [, setAz] = useState(0) // keeps the slider's announced value current
  const showView = (id: ViewId) => {
    const v = VIEWS.find((x) => x.id === id)!
    const turns = Math.round((aim.current.az - v.az) / 360) // shortest way round
    aim.current = { az: v.az + turns * 360, el: v.el }
    orbit(aim.current.az, aim.current.el, 1.1, { zoom: v.zoom, lx: v.look[0], ly: v.look[1], lz: v.look[2] })
    setZoom(v.zoom)
    setView(id)
  }
  const nudge = (daz: number, del: number, duration = 0.35) => {
    aim.current = { az: aim.current.az + daz, el: gsap.utils.clamp(-6, 30, aim.current.el + del) }
    // a close view aims at one part of the car: turning around that point would swing the lens through the body,
    // so the first turn hands the aim back to the middle and steps the camera out to a safe orbit
    const u = rig.user
    const close = u.lx || u.ly || u.lz || u.zoom < SAFE_ZOOM
    orbit(aim.current.az, aim.current.el, close ? 0.7 : duration, close ? { lx: 0, ly: 0, lz: 0, zoom: Math.max(u.zoom, SAFE_ZOOM) } : {})
    if (close) setZoom((z) => Math.max(z, SAFE_ZOOM))
    setAz(Math.round(aim.current.az))
    setView(null)
  }
  const zoomBy = (k: number) => {
    const u = rig.user
    const min = u.lx || u.ly || u.lz ? 0.4 : SAFE_ZOOM // close views keep their own framing
    const z = gsap.utils.clamp(min, 1.3, zoom * k)
    setZoom(z)
    gsap.to(rig.user, { zoom: z, duration: reduced ? 0 : 0.6, ease: 'power3.out', onUpdate: draw })
  }
  const reset = () => { setPaint('black'); showView('front') }

  const drag = useRef<{ x: number; y: number } | null>(null)
  const onDown = (e: PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return
    drag.current = { x: e.clientX, y: e.clientY }
    e.currentTarget.setPointerCapture(e.pointerId)
  }
  const onMove = (e: PointerEvent<HTMLDivElement>) => {
    const d = drag.current
    if (!d) return
    const dx = e.clientX - d.x
    const dy = e.pointerType === 'touch' ? 0 : e.clientY - d.y // vertical touch belongs to page scrolling
    if (!dx && !dy) return
    drag.current = { x: e.clientX, y: e.clientY }
    nudge(-dx * (tall ? 0.6 : 0.32), dy * 0.12)
  }
  const onUp = () => { drag.current = null }
  const onKey = (e: KeyboardEvent) => {
    if (e.key === '+' || e.key === '=') { e.preventDefault(); zoomBy(1 / 1.2); return }
    if (e.key === '-') { e.preventDefault(); zoomBy(1.2); return }
    const k = { ArrowLeft: 15, ArrowRight: -15 }[e.key]
    if (!k) return
    e.preventDefault()
    nudge(k, 0, 0.5)
  }

  const retry = () => {
    import('./Stage').then((m) => m.clearModel()).catch(() => {})
    setStage(() => lazy(loadStage))
    setAttempt((n) => n + 1)
    setStatus(webgl() ? 'loading' : 'failed')
  }

  const section = (id: Chapter, label: string, children: ReactNode) => (
    <section id={id} data-chapter={id} aria-labelledby={label} className={`chapter chapter--${id}${chapter === id ? ' is-active' : ''}`}
      onFocus={() => { if (chapter !== id) go(id) }} // keyboard focus brings its chapter into view
    >
      {children}
    </section>
  )

  return (
    <div ref={root} className="film">
      <div className={`stage stage--${status}`}>
        {status === 'failed' ? (
          <img className="stage__poster" src={import.meta.env.BASE_URL + 'poster.webp'} alt="Black BMW M4 Competition coupé, head-on with its lights on, at dusk by the sea" />
        ) : (
          <FailGuard key={attempt} onError={failed}>
            <Suspense fallback={null}>
              {mount && <Stage paint={paint} instant={reduced} onReady={ready} onError={failed} />}
            </Suspense>
          </FailGuard>
        )}

        {section('form', 'h-form', <>
          <h2 id="h-form" className="display" data-in>A long bonnet<br />for a long engine.</h2>
          <ul className="notes">
            {NOTES.map((n) => (
              <li key={n.id} data-in className={`note note--${n.id}${n.below ? ' note--below' : ''}`}>
                <div className="note__pin" ref={(el) => {
                  if (!el) return
                  const entry = { el, at: n.at }
                  rig.notes.push(entry)
                  return () => { rig.notes = rig.notes.filter((x) => x !== entry) }
                }}>
                  <p><strong>{n.title}</strong> {n.text}</p>
                </div>
              </li>
            ))}
          </ul>
        </>)}

        {section('presence', 'h-presence',
          <h2 id="h-presence">
            <span data-in>Wide haunches. Carbon roof.</span>{' '}
            <span data-in>Every line has a job.</span>
          </h2>,
        )}

        {section('studio', 'h-studio', <>
          <h2 id="h-studio" className="display" data-in>Walk around it.</h2>
          {status !== 'failed' && (
            <div
              className="orbit" data-in role="slider" tabIndex={0}
              aria-label="Rotate the car" aria-valuemin={0} aria-valuemax={359}
              aria-valuenow={((Math.round(aim.current.az) % 360) + 360) % 360}
              aria-valuetext={view ? `${view} view` : 'custom angle'}
              onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp} onKeyDown={onKey}
            />
          )}
          {status !== 'failed' && (
            <div className="panel" data-in>
              <fieldset className="paints">
                <legend>Paint <span className="paints__name">{PAINTS.find((p) => p.id === paint)!.name}</span></legend>
                <div className="row">
                  {PAINTS.map((p) => (
                    <button key={p.id} type="button" className="paint" aria-pressed={paint === p.id} onClick={() => setPaint(p.id)}>
                      <i style={{ background: p.swatch }} />{p.name}
                    </button>
                  ))}
                </div>
              </fieldset>
              <fieldset className="views">
                <legend>View</legend>
                <div className="row">
                  {VIEWS.map((v) => (
                    <button key={v.id} type="button" className="view" aria-pressed={view === v.id} onClick={() => showView(v.id)}>{v.name}</button>
                  ))}
                </div>
              </fieldset>
              <fieldset className="zoom">
                <legend>Zoom</legend>
                <div className="row">
                  <button type="button" className="view" onClick={() => zoomBy(1 / 1.2)} disabled={zoom <= (view === 'wheel' || view === 'lights' ? 0.4 : SAFE_ZOOM)} aria-label="Zoom in">+</button>
                  <button type="button" className="view" onClick={() => zoomBy(1.2)} disabled={zoom >= 1.3} aria-label="Zoom out">−</button>
                  <button type="button" className="view view--reset" onClick={reset}>Reset</button>
                </div>
              </fieldset>
              <p className="hint">Drag to turn, or use the arrow keys and + / −. Colours are illustrative, not factory paints.</p>
            </div>
          )}
        </>)}

        {section('closing', 'h-closing', <>
          <h2 id="h-closing" className="display" data-in>Seen from<br />every side.</h2>
          <div data-in className="chapter__action">
            <button type="button" className="btn btn--solid magnetic" onClick={onConfigure}>Configure yours</button>
          </div>
        </>)}

        <p className="stage__status" role="status">
          {status === 'loading' && 'Bringing the car in…'}
        </p>
        {status === 'failed' && (
          <div className="stage__error" role="alert">
            <span>The 3D car couldn’t load, so paint and view controls are off.</span>
            <button type="button" className="btn" onClick={retry}>Try again</button>
          </div>
        )}
      </div>
    </div>
  )
}
