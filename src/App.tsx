import { useCallback, useEffect, useRef, useState } from 'react'
import { useReducedMotion } from './lib/useReducedMotion'
import { ScrollTrigger } from './lib/motion'
import { Nav } from './components/Nav'
import { Hero } from './components/Hero'
import { Film } from './film/Film'
import { Performance } from './components/Performance'
import { Interior } from './components/Interior'
import { EngineSound } from './components/EngineSound'
import { Configurator } from './components/Configurator'
import { SpecSheet } from './components/SpecSheet'
import { Collection } from './components/Collection'
import { Compare } from './components/Compare'
import { Finale } from './components/Finale'
import { Cursor } from './components/Cursor'
import { type Chapter, type PaintId } from './film/rig'
import { SPEC_SOURCE } from './config/specs'
import { COCKPIT, COLLECTION_PHOTOS as CP, ENGINE_AUDIO, FOOTAGE, MUSIC_CREDIT } from './config/media'

/** Page anchors that live inside the scroll-driven 3D film. */
const IN_FILM: Record<string, Chapter> = { machine: 'form', explore: 'studio' }

export default function App() {
  const reduced = useReducedMotion()
  const [settled, setSettled] = useState(false) // load the 3D car after the first screen, or on the first scroll
  const [chapter, setChapter] = useState<Chapter>('arrival')
  const [paint, setPaint] = useState<PaintId>('black')
  const filmGo = useRef<(c: Chapter) => void>(() => {})
  const follow = useRef(0)

  const go = useCallback((id: string, instant = false) => {
    if (id === 'top') { window.scrollTo({ top: 0, behavior: reduced ? 'instant' : 'smooth' }); document.getElementById('h-top')?.focus({ preventScroll: true }); return }
    if (IN_FILM[id]) {
      filmGo.current(IN_FILM[id])
      // move keyboard focus along with the view (the heading is already focusable via the chapter's own handler)
      const h = document.getElementById(`h-${IN_FILM[id]}`)
      h?.setAttribute('tabindex', '-1'); h?.focus({ preventScroll: true })
      return
    }
    const el = document.getElementById(id)
    if (!el) return
    // pinned sections sit inside a spacer; scroll to where the pin starts
    const target = () => {
      const st = ScrollTrigger.getAll().find((s) => s.trigger === el && s.pin)
      return st ? st.start : el.getBoundingClientRect().top + window.scrollY
    }
    let top = target()
    window.scrollTo({ top, behavior: reduced || instant ? 'instant' : 'smooth' })
    // soon after load the 3D chapters above are still adding their scroll length, so the section can move while the
    // page scrolls to it; follow it for a few seconds unless the visitor takes over
    if (!instant) {
      setSettled(true)
      clearInterval(follow.current)
      let n = 0
      const stop = () => { clearInterval(follow.current); window.removeEventListener('wheel', stop); window.removeEventListener('touchstart', stop); window.removeEventListener('keydown', stop) }
      window.addEventListener('wheel', stop, { once: true, passive: true })
      window.addEventListener('touchstart', stop, { once: true, passive: true })
      window.addEventListener('keydown', stop, { once: true })
      let last = -1, still = 0
      follow.current = window.setInterval(() => {
        const t = target(), y = window.scrollY
        if (Math.abs(t - top) > 2) { top = t; window.scrollTo({ top, behavior: Math.abs(y - t) > window.innerHeight ? 'smooth' : 'instant' }) }
        else if (Math.abs(y - last) < 1 && Math.abs(y - t) > 2) window.scrollTo({ top: t, behavior: 'instant' }) // the scroll stopped short
        still = Math.abs(y - t) <= 2 ? still + 1 : 0
        last = y
        if (still >= 3 || ++n >= 25) stop()
      }, 300)
    }
    el.querySelector<HTMLElement>('h2')?.setAttribute('tabindex', '-1')
    el.querySelector<HTMLElement>('h2')?.focus({ preventScroll: true })
  }, [reduced])

  useEffect(() => {
    const t = setTimeout(() => setSettled(true), 5000)
    const on = () => { if (window.scrollY > window.innerHeight * 0.3) setSettled(true) }
    window.addEventListener('scroll', on, { passive: true })
    return () => { clearTimeout(t); window.removeEventListener('scroll', on) }
  }, [])

  // a shared build or a section link (#build=…, #performance) opens there
  useEffect(() => {
    const h = location.hash.slice(1)
    const id = h.startsWith('build=') ? 'configurator' : h
    if (!id || id === 'top' || (!IN_FILM[id] && !document.getElementById(id))) return
    setSettled(true)
    // the 3D chapters above add their scroll length as they load, so keep landing on it until the page stops growing
    let n = 0
    const t = setInterval(() => { ScrollTrigger.refresh(); go(id, true); if (++n >= 12) clearInterval(t) }, 400)
    const stop = () => clearInterval(t)
    window.addEventListener('wheel', stop, { once: true, passive: true })
    window.addEventListener('touchstart', stop, { once: true, passive: true })
    window.addEventListener('keydown', stop, { once: true })
    return () => { stop(); window.removeEventListener('wheel', stop); window.removeEventListener('touchstart', stop); window.removeEventListener('keydown', stop) }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return (
    <>
      <Cursor reduced={reduced} />
      <a className="skip-link" href="#studio" onClick={(e) => { e.preventDefault(); go('explore') }}>Skip to the 3D explorer</a>
      <Nav go={go} />
      <main>
        <Hero go={go} />
        <Film reduced={reduced} mount={settled} chapter={chapter} onChapter={setChapter} goRef={filmGo}
          paint={paint} setPaint={setPaint} onConfigure={() => go('configurator')} />
        <Performance reduced={reduced} />
        <Interior reduced={reduced} />
        <EngineSound />
        <SpecSheet />
        <Configurator paint={paint} onPaint={setPaint} reduced={reduced} />
        <Collection reduced={reduced} />
        <Compare />
        <Finale reduced={reduced} go={go} />
      </main>
      <footer className="footer">
        <div className="footer__brand"><span className="stripes" aria-hidden="true"><i /><i /><i /></span> M4 Competition</div>
        <p>Independent design concept. Not affiliated with, or endorsed by, BMW AG.</p>
        <p>
          3D model: <a href="https://sketchfab.com/3d-models/2021-bmw-m4-competition-d3f07b471d9f4a2c9a2acf79d88a3645">2021 BMW M4 Competition</a> by{' '}
          <a href="https://sketchfab.com/ngon_3d">Ricy (ngon_3d)</a>, used with permission for this non-commercial site.
        </p>
        <p>Opening and closing films: stock footage by <a href={FOOTAGE.url}>{FOOTAGE.by}</a> on Pexels, cut to the music &ldquo;Trailer Sport Stylish&rdquo; by <a href={MUSIC_CREDIT.url}>{MUSIC_CREDIT.by}</a> on Pixabay.</p>
        <p>
          Photos on Pexels: interior by <a href={COCKPIT.url}>{COCKPIT.by}</a>; M2 by <a href={CP.m2.url}>{CP.m2.by}</a>, M3 by{' '}
          <a href={CP.m3.url}>{CP.m3.by}</a>, M5 by <a href={CP.m5.url}>{CP.m5.by}</a>, M8 by <a href={CP.m8.url}>{CP.m8.by}</a>.
        </p>
        <p>Engine sound: a recording of an M4 by <a href={ENGINE_AUDIO.url}>{ENGINE_AUDIO.by}</a> (Freesound, via Pixabay), cut for this site.</p>
        <p>Specifications: <a href={SPEC_SOURCE.url}>{SPEC_SOURCE.name}</a>; M range figures from BMW Group US press releases for each model. Prices are for demonstration only.</p>
      </footer>
    </>
  )
}
