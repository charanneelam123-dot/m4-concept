/**
 * The M line-up as a horizontal, scroll-driven reel. Each model is a large plate: a real photograph (Pexels photos,
 * credited in the footer; the M4 is a frame from the site's own film) under its name and chassis code. The names and
 * codes follow the cars in the photos.
 */
import { useRef } from 'react'
import { gsap, ScrollTrigger, useGSAP } from '../lib/motion'
import { COLLECTION_PHOTOS as P } from '../config/media'

const MODELS: { name: string; code: string; body: string; line: string; tint: string; img: string; alt: string; pos: string; current?: boolean; hp?: number; zero?: number; drive?: string }[] = [
  // pos: where the car sits in the photo, so a narrow phone crop keeps it in frame
  { name: 'M2 Competition', code: 'F87', hp: 405, drive: 'RWD', body: 'Coupé', line: 'The compact one. Short, wide and rear-drive at heart.', tint: '#16588e', img: P.m2.src, alt: 'A blue M2 Competition outside a stone building', pos: '62% 70%' },
  { name: 'M3 Competition', code: 'G80', hp: 523, zero: 3.4, drive: 'AWD', body: 'Sedan', line: 'Four doors, the same straight-six.', tint: '#81c4ff', img: P.m3.src, alt: 'A blue M3 Competition sedan parked by a glass building', pos: '50% 55%' },
  { name: 'M4 Competition', code: 'G82', hp: 523, zero: 3.4, drive: 'AWD', body: 'Coupé', line: 'The one on this page.', tint: '#e7222e', current: true, img: P.m4.src, alt: 'The M4 Competition by the sea at dusk', pos: '45% 55%' },
  { name: 'M5 Competition', code: 'F90', hp: 617, zero: 3.1, drive: 'AWD', body: 'Sedan', line: 'The executive express.', tint: '#c0c0c0', img: P.m5.src, alt: 'A teal M5 Competition under street lights at night', pos: '50% 60%' },
  { name: 'M8 Competition', code: 'F92', hp: 617, zero: 3.0, drive: 'AWD', body: 'Coupé', line: 'Grand touring, at full stretch.', tint: '#16588e', img: P.m8.src, alt: 'A black M8 Competition coupé at speed', pos: '50% 50%' },
]

export function Collection({ reduced }: { reduced: boolean }) {
  const root = useRef<HTMLElement>(null)
  const track = useRef<HTMLDivElement>(null)

  useGSAP(() => {
    if (reduced) return
    const mm = gsap.matchMedia()
    // a horizontal reel on wider screens; a plain vertical list on phones
    mm.add('(min-width: 821px)', () => {
      const dist = () => track.current!.scrollWidth - window.innerWidth
      const tween = gsap.to(track.current, { x: () => -dist(), ease: 'none' })
      const st = ScrollTrigger.create({ trigger: root.current, start: 'top top', end: () => `+=${dist()}`, pin: true, scrub: 0.6, animation: tween, invalidateOnRefresh: true })
      gsap.utils.toArray<HTMLElement>('.plate__name', track.current).forEach((el) => {
        gsap.fromTo(el, { xPercent: 10 }, { xPercent: -4, ease: 'none', scrollTrigger: { trigger: el.parentElement, containerAnimation: tween, start: 'left right', end: 'right left', scrub: true } })
      })
      return () => st.kill()
    })
    return () => mm.revert()
  }, { scope: root, dependencies: [reduced] })

  return (
    <section id="collection" ref={root} className="collection" aria-labelledby="h-collection">
      <div ref={track} className="collection__track">
        <div className="collection__intro">
          <h2 id="h-collection" className="display">One letter.<br />Five characters.</h2>
        </div>
        {MODELS.map((m) => (
          <article key={m.code} className={`plate${m.current ? ' plate--current' : ''}`} style={{ '--tint': m.tint, '--pos': m.pos } as React.CSSProperties}>
            <img className="plate__photo" src={m.img} alt={m.alt} loading="lazy" decoding="async" />
            <span className="plate__shade" aria-hidden="true" />
            <p className="plate__code" aria-hidden="true">{m.code}</p>
            <h3 className="plate__name">{m.name}</h3>
            <p className="plate__meta"><span>{m.body}</span><span>{m.code}</span></p>
            <p className="plate__line">{m.line}</p>
            {m.hp && (
              <dl className="plate__stats">
                <div><dt>Power</dt><dd>{m.hp}<small>hp</small></dd></div>
                {m.zero && <div><dt>0–60 mph</dt><dd>{m.zero.toFixed(1)}<small>s</small></dd></div>}
                <div><dt>Drive</dt><dd>{m.drive}</dd></div>
              </dl>
            )}
            <span className="plate__stripe" aria-hidden="true" />
          </article>
        ))}
      </div>
    </section>
  )
}
