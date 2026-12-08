/**
 * The M line-up as a horizontal, scroll-driven reel. Each model is a large plate: a real photograph (Pexels photos,
 * credited in the footer; the M4 is a frame from the site's own film) under its name and chassis code. The names and
 * codes follow the cars in the photos.
 */
import { useRef } from 'react'
import { gsap, ScrollTrigger, useGSAP } from '../lib/motion'
import { MODELS } from '../config/models'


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
            {(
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
