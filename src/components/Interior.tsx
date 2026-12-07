/**
 * The cockpit: a real photograph of the G80 M3 cockpit, which the M4 shares (Pexels photo 12687849 by Matt Weissinger,
 * Pexels licence), cropped below the windscreen. Scrolling moves a virtual camera from one feature to the next; the
 * ambient light colour is the visitor's to choose and glows along the console trim.
 */
import { useRef, useState } from 'react'
import { gsap, ScrollTrigger, useGSAP } from '../lib/motion'
import { COCKPIT } from '../config/media'

// x, y: the feature's position in % of the photo; s: how far the camera pushes in
const FEATURES = [
  { id: 'wheel', title: 'M steering wheel', text: 'Carbon and perforated leather, with orange stitching and a centre marker.', x: 52, y: 30, s: 1.5 },
  { id: 'mbuttons', title: 'M1 and M2 buttons', text: 'Red buttons on the wheel recall two stored driving setups.', x: 36, y: 26, s: 2.2 },
  { id: 'display', title: 'Control display', text: 'The centre screen sits high, close to the driver’s line of sight.', x: 76, y: 10, s: 1.8 },
  { id: 'carbon', title: 'Carbon-fibre trim', text: 'Exposed weave on the wheel spokes and the centre console.', x: 86, y: 54, s: 1.9 },
  { id: 'ambient', title: 'Ambient lighting', text: 'A thin line of light traces the console trim. Pick its colour below.', x: 82, y: 58, s: 1.4 },
  { id: 'console', title: 'Centre console', text: 'Gear selector, drive-mode and setup buttons grouped by the hand.', x: 91, y: 48, s: 1.8 },
  { id: 'seats', title: 'M sport seats', text: 'Deep bolsters in Kyalami orange leather hold you through fast corners.', x: 76, y: 86, s: 1.5 },
] as const

const AMBIENT = [
  { name: 'M blue', c: '#81c4ff' },
  { name: 'Red', c: '#e7222e' },
  { name: 'White', c: '#f2f4f7' },
  { name: 'Amber', c: '#ffae42' },
]

function Cockpit() {
  return (
    <div className="cockpit">
      <img src={COCKPIT.src} alt="The M cockpit: carbon M steering wheel with red M1 and M2 buttons, centre display, console and orange leather seat" decoding="async" loading="lazy" />
      {/* the ambient light, drawn along the chrome edge of the console */}
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
        <path d="M70 50 Q82 58 100 70" stroke="var(--ambient)" strokeWidth="9" fill="none" vectorEffect="non-scaling-stroke" opacity="0.35" filter="url(#ck-glow)" />
        <path d="M70 50 Q82 58 100 70" stroke="var(--ambient)" strokeWidth="2" fill="none" vectorEffect="non-scaling-stroke" opacity="0.9" />
        <defs><filter id="ck-glow" x="-10%" y="-50%" width="120%" height="200%"><feGaussianBlur stdDeviation="0.8" /></filter></defs>
      </svg>
    </div>
  )
}

export function Interior({ reduced }: { reduced: boolean }) {
  const root = useRef<HTMLElement>(null)
  const cam = useRef<HTMLDivElement>(null)
  const [active, setActive] = useState(0)
  const [ambient, setAmbient] = useState(AMBIENT[0].c)

  useGSAP(() => {
    const items = FEATURES.length
    if (reduced) return
    gsap.set(cam.current, { xPercent: 0, yPercent: 0, scale: 1 })
    const tl = gsap.timeline({ defaults: { ease: 'sine.inOut', duration: 1 } })
    // centre the feature's point (x, y in % of the view) and scale about the middle
    const lim = (v: number, s: number) => Math.max(-50 * (s - 1), Math.min(50 * (s - 1), v)) // never past the photo's edges
    FEATURES.forEach((f) => tl.to(cam.current, { xPercent: lim(f.s * (50 - f.x), f.s), yPercent: lim(f.s * (50 - f.y), f.s), scale: f.s }))
    tl.to(cam.current, { xPercent: 0, yPercent: 0, scale: 1 })
    ScrollTrigger.create({
      trigger: root.current, start: 'top top', end: `+=${items * 70}%`, pin: true, scrub: 0.8, animation: tl,
      // tween k lands on feature k at (k + 1) / (items + 1); highlight it from halfway in until halfway to the next
      onUpdate: (self) => setActive(Math.max(0, Math.min(items - 1, Math.round(self.progress * (items + 1) - 1)))),
    })
  }, { scope: root, dependencies: [reduced] })

  return (
    <section id="interior" ref={root} className="interior" aria-labelledby="h-interior" style={{ '--ambient': ambient } as React.CSSProperties}>
      <div className="interior__view">
        <div ref={cam} className="interior__cam"><Cockpit /></div>
      </div>
      <div className="interior__copy">
        <p className="eyebrow">Interior</p>
        <h2 id="h-interior" className="display">Your command<br />center.</h2>
        <p className="features__count" aria-hidden="true">{String(active + 1).padStart(2, '0')} / {String(FEATURES.length).padStart(2, '0')}</p>
        <ol className="features">
          {FEATURES.map((f, i) => (
            <li key={f.id} className={i === active ? 'is-active' : ''} aria-current={i === active ? 'step' : undefined}>
              <strong>{f.title}</strong><span>{f.text}</span>
            </li>
          ))}
        </ol>
        <fieldset className="ambient">
          <legend>Ambient light</legend>
          <div className="row">
            {AMBIENT.map((a) => (
              <button key={a.c} type="button" className="swatch" aria-pressed={ambient === a.c} onClick={() => setAmbient(a.c)}>
                <i style={{ background: a.c }} />{a.name}
              </button>
            ))}
          </div>
        </fieldset>
        <p className="source">Photo: <a href={COCKPIT.url}>{COCKPIT.by}</a> / Pexels. The M3 and M4 share this cockpit; the light line is added.</p>
      </div>
    </section>
  )
}
