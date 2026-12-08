import { lazy, Suspense, useEffect, useMemo, useRef, useState, type PointerEvent } from 'react'
import { PAINTS, type PaintId } from '../film/rig'
import { FailGuard, webgl } from '../film/FailGuard'
import type { ConfigView } from '../film/ConfigStage'
import { COCKPIT } from '../config/media'

// the site's own 3D car, loaded only when the configurator comes near
const ConfigStage = lazy(() => import('../film/ConfigStage'))
// the view names live here too, so the buttons render before the 3D code has loaded
const ANGLES: { id: ConfigView; name: string }[] = [{ id: 'side', name: 'Side' }, { id: 'front34', name: 'Front ¾' }, { id: 'front', name: 'Front' }, { id: 'rear', name: 'Rear' }]

/** Demonstration pricing only. These are not BMW's prices. */
const BASE = 90000
const PAINT_PRICE: Record<PaintId, number> = { black: 0, white: 0, blue: 750, silver: 750, red: 1950, green: 1950, yellow: 1950 }
const WHEELS = [
  { id: 'dark', name: 'Double-spoke, dark grey', price: 0, color: '#2e3034' },
  { id: 'bronze', name: 'Forged, gold bronze', price: 1500, color: '#8a6a3a' },
  { id: 'silver', name: 'Forged, bright silver', price: 1500, color: '#b8bcc2' },
]
const UPHOLSTERY = [
  { id: 'black', name: 'Black', price: 0, swatch: '#141414' },
  { id: 'blue', name: 'Black and M blue', price: 1000, swatch: '#16588e' },
  { id: 'red', name: 'Red and black', price: 1000, swatch: '#8e1c22' },
]
const CALIPERS = [
  { id: 'blue', name: 'Blue', price: 0, color: '#16588e' },
  { id: 'red', name: 'Red', price: 300, color: '#e7222e' },
  { id: 'black', name: 'Black', price: 300, color: '#111111' },
]
const PACKS = [
  { id: 'carbon', name: 'Carbon exterior package', note: 'Carbon mirror caps, splitter and diffuser', price: 5000 },
  { id: 'driver', name: 'M Driver’s Package', note: 'Raises the limited top speed from 155 to 180 mph', price: 2500 },
]

type Config = { paint: PaintId; wheel: string; seat: string; caliper: string; packs: string[] }
const KEY = 'm4-config'
const DEFAULT: Config = { paint: 'black', wheel: 'dark', seat: 'black', caliper: 'blue', packs: [] }

function read(): Config {
  try {
    const hash = new URLSearchParams(location.hash.slice(1)).get('build')
    const raw = hash ? atob(hash) : localStorage.getItem(KEY)
    if (raw) {
      // a shared link is anyone's text: keep only values the configurator offers
      const c = JSON.parse(raw) as Partial<Config>
      const pick = <T extends string>(v: unknown, list: readonly { id: T }[], d: T) => (list.find((x) => x.id === v)?.id ?? d)
      return {
        paint: pick(c.paint, PAINTS, DEFAULT.paint),
        wheel: pick(c.wheel, WHEELS, DEFAULT.wheel),
        seat: pick(c.seat, UPHOLSTERY, DEFAULT.seat),
        caliper: pick(c.caliper, CALIPERS, DEFAULT.caliper),
        packs: Array.isArray(c.packs) ? PACKS.filter((k) => c.packs!.includes(k.id)).map((k) => k.id) : [],
      }
    }
  } catch { /* bad link or storage */ }
  return DEFAULT
}
/** The build saved on this device, if any: the finale ends on it. */
export function savedBuild() {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return null
    const c = JSON.parse(raw) as Partial<Config>
    const paint = PAINTS.find((p) => p.id === c.paint)
    const wheel = WHEELS.find((w) => w.id === c.wheel)
    if (!paint || !wheel) return null
    const seat = UPHOLSTERY.find((u) => u.id === c.seat) ?? UPHOLSTERY[0]
    const caliper = CALIPERS.find((k) => k.id === c.caliper) ?? CALIPERS[0]
    const packs = PACKS.filter((k) => Array.isArray(c.packs) && c.packs.includes(k.id))
    const total = BASE + PAINT_PRICE[paint.id] + wheel.price + seat.price + caliper.price + packs.reduce((a, k) => a + k.price, 0)
    return { paint: paint.name, swatch: paint.swatch, wheel: wheel.name, total: usd(total) }
  } catch { return null }
}
function usd(n: number) { return n.toLocaleString('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }) }
const plus = (n: number) => (n ? `+${usd(n)}` : 'Included')

/** Side view drawn for this page, recoloured live. Not a photograph. */
function Profile({ paint, wheel, caliper, carbon }: { paint: string; wheel: string; caliper: string; carbon: boolean }) {
  const trim = carbon ? '#1c1d20' : paint
  const Wheel = ({ x }: { x: number }) => (
    <g transform={`translate(${x} 236)`}>
      <circle r="62" fill="#08080a" />
      <circle r="47" fill="#151518" />
      <rect x="10" y="-34" width="18" height="40" rx="6" fill={caliper} />
      {Array.from({ length: 10 }, (_, i) => (
        <path key={i} d="M-3 -9 L-5 -45 L5 -45 L3 -9 Z" fill={wheel} transform={`rotate(${i * 36})`} />
      ))}
      <circle r="46" fill="none" stroke={wheel} strokeWidth="3" />
      <circle r="11" fill={wheel} /><circle r="5" fill="#0b0b0c" />
    </g>
  )
  return (
    <svg viewBox="0 0 820 320" className="profile" role="img" aria-label="Side view illustration of the configured coupé">
      <defs>
        <linearGradient id="sheen" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity="0.38" /><stop offset="0.35" stopColor="#fff" stopOpacity="0.06" />
          <stop offset="0.62" stopColor="#000" stopOpacity="0.05" /><stop offset="1" stopColor="#000" stopOpacity="0.55" />
        </linearGradient>
        <linearGradient id="glassG" x1="0" x2="1"><stop offset="0" stopColor="#05070a" /><stop offset="0.6" stopColor="#1a2230" /><stop offset="1" stopColor="#07090c" /></linearGradient>
        <radialGradient id="floorG" cx="50%" cy="50%" r="50%"><stop offset="0" stopColor="#000" stopOpacity="0.9" /><stop offset="1" stopColor="#000" stopOpacity="0" /></radialGradient>
      </defs>
      <ellipse cx="410" cy="298" rx="380" ry="18" fill="url(#floorG)" />
      {/* body: long bonnet, low roof, fastback */}
      <path id="body" d="M58 246 L54 206 Q56 182 84 172 L150 160 Q210 150 268 112 Q318 82 392 80 Q462 80 520 116 L566 146 Q660 156 728 170 Q768 178 772 206 L774 246 Z" fill={paint} />
      <path d="M58 246 L54 206 Q56 182 84 172 L150 160 Q210 150 268 112 Q318 82 392 80 Q462 80 520 116 L566 146 Q660 156 728 170 Q768 178 772 206 L774 246 Z" fill="url(#sheen)" />
      {/* glasshouse */}
      <path d="M188 156 Q240 130 284 106 Q330 90 392 90 Q452 90 500 118 L540 148 Z" fill="url(#glassG)" />
      <path d="M392 90 L398 150" stroke={paint} strokeWidth="7" />
      <path d="M188 156 L540 148" stroke="#000" strokeOpacity="0.5" strokeWidth="3" />
      {/* shoulder line, side gill, door */}
      <path d="M96 182 Q420 168 740 186" stroke="#fff" strokeOpacity="0.22" strokeWidth="2" fill="none" />
      <path d="M560 192 L584 186 L582 214 L560 218 Z" fill="#0a0a0c" />
      <path d="M398 152 L404 236" stroke="#000" strokeOpacity="0.3" strokeWidth="1.5" />
      {/* lamps */}
      <path d="M738 182 Q760 186 768 196 L742 196 Z" fill="#dff2ff" />
      <path d="M58 186 L86 178 L88 192 L60 196 Z" fill="#b01018" />
      {/* carbon or painted lower trim */}
      <path d="M100 246 L740 246 L732 258 L110 258 Z" fill={trim} />
      <path d="M714 246 L774 246 L772 262 L718 262 Z" fill={carbon ? '#1c1d20' : '#0d0d0f'} />
      <path d="M56 236 L100 246 L100 254 L60 252 Z" fill={carbon ? '#1c1d20' : '#0d0d0f'} />
      <path d="M232 104 L254 100 L256 112 L236 116 Z" fill={trim} />
      {/* wheel arches */}
      <circle cx="184" cy="236" r="70" fill="#050506" />
      <circle cx="636" cy="236" r="70" fill="#050506" />
      <Wheel x={184} />
      <Wheel x={636} />
    </svg>
  )
}

/**
 * The upholstery on the real cockpit photo. The seats are the only strongly coloured thing in that frame, so a hue
 * shift recolours them and leaves the black trim around them as it is.
 */
const SEAT_FILTER: Record<string, string> = {
  black: 'saturate(0) brightness(0.5) contrast(1.15)',
  blue: 'hue-rotate(185deg) saturate(1.15) brightness(0.78)',
  red: 'hue-rotate(-16deg) saturate(1.35) brightness(0.82)',
}
function Seat({ seat, load }: { seat: string; load: boolean }) {
  return (
    <figure className="seat">
      <div className="seat__photo" style={{ backgroundImage: load ? `url(${COCKPIT.src})` : undefined, filter: SEAT_FILTER[seat] }} role="img" aria-label="Seat preview: the cockpit photo with the chosen upholstery colour" />
      <figcaption>Colour preview on the cockpit photo</figcaption>
    </figure>
  )
}

export function Configurator({ paint, onPaint, reduced }: { paint: PaintId; onPaint: (p: PaintId) => void; reduced: boolean }) {
  const [angle, setAngle] = useState<{ id: ConfigView; n: number }>({ id: 'side', n: 0 }) // n: pressing an angle again after a drag swings back
  const [turned, setTurned] = useState(false) // dragged away from the chosen angle
  const [cfg, setCfg] = useState<Config>(() => ({ ...read() }))
  const [saved, setSaved] = useState<{ note: string; url: string } | null>(null)
  const [delta, setDelta] = useState<{ n: number; key: number } | null>(null)

  // the 3D car follows the configurator's paint, and the configurator follows the studio's
  useEffect(() => { onPaint(cfg.paint) }, []) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (paint !== cfg.paint) setCfg((c) => ({ ...c, paint })) }, [paint]) // eslint-disable-line react-hooks/exhaustive-deps

  const lines = (c: Config) => {
    const p = PAINTS.find((x) => x.id === c.paint)!
    const w = WHEELS.find((x) => x.id === c.wheel)!
    const s = UPHOLSTERY.find((x) => x.id === c.seat)!
    const k = CALIPERS.find((x) => x.id === c.caliper)!
    return [
      { label: 'M4 Competition xDrive Coupé', value: BASE },
      { label: `Paint: ${p.name}`, value: PAINT_PRICE[p.id] },
      { label: `Wheels: ${w.name}`, value: w.price },
      { label: `Upholstery: ${s.name}`, value: s.price },
      { label: `Brake calipers: ${k.name}`, value: k.price },
      ...PACKS.filter((x) => c.packs.includes(x.id)).map((x) => ({ label: x.name, value: x.price })),
    ]
  }
  const sum = (c: Config) => lines(c).reduce((a, l) => a + l.value, 0)
  const list = useMemo(() => lines(cfg), [cfg]) // eslint-disable-line react-hooks/exhaustive-deps
  const total = sum(cfg)

  const set = (patch: Partial<Config>) => {
    const next = { ...cfg, ...patch }
    const d = sum(next) - total
    if (d) setDelta({ n: d, key: Date.now() })
    setCfg(next)
    if (patch.paint) onPaint(patch.paint)
    setSaved(null)
  }
  const togglePack = (id: string) => set({ packs: cfg.packs.includes(id) ? cfg.packs.filter((p) => p !== id) : [...cfg.packs, id] })

  const save = async () => {
    const json = JSON.stringify(cfg)
    try { localStorage.setItem(KEY, json) } catch { /* storage off */ }
    window.dispatchEvent(new Event('m4:saved'))
    const url = `${location.origin}${location.pathname}#build=${btoa(json)}`
    // phones get the share sheet; elsewhere the link is copied, and always shown, so it is never lost
    if (navigator.share && matchMedia('(pointer: coarse)').matches) {
      try { await navigator.share({ title: 'My M4 Competition build', url }); setSaved({ note: 'Saved on this device and shared.', url }); return }
      catch { /* closed the sheet: fall through to the link */ }
    }
    try { await navigator.clipboard.writeText(url); setSaved({ note: 'Saved on this device. Link copied.', url }) }
    catch { setSaved({ note: 'Saved on this device. Copy the link to share it.', url }) }
  }
  const reset = () => { set({ ...DEFAULT }); onPaint(DEFAULT.paint) }

  const paintHex = PAINTS.find((p) => p.id === cfg.paint)!.swatch
  const view = useRef<HTMLDivElement>(null)
  const [near, setNear] = useState(false)
  const [live, setLive] = useState(false)
  const [failed, setFailed] = useState(false)
  useEffect(() => {
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return
      io.disconnect()
      if (webgl()) setNear(true); else setFailed(true)
    }, { rootMargin: '150% 0px' })
    io.observe(view.current!)
    return () => io.disconnect()
  }, [])
  const onLive = useMemo(() => () => setLive(true), [])
  const onFail = useMemo(() => () => { setFailed(true); setLive(false) }, [])

  // drag the car round; vertical touch movement stays with the page
  const spin = useRef<((deg: number) => void) | null>(null)
  const drag = useRef<number | null>(null)
  const onDown = (e: PointerEvent<HTMLDivElement>) => { if (live && e.button === 0) { drag.current = e.clientX; e.currentTarget.setPointerCapture(e.pointerId) } }
  const onMove = (e: PointerEvent<HTMLDivElement>) => {
    if (drag.current === null || !spin.current) return
    const dx = e.clientX - drag.current
    drag.current = e.clientX
    if (dx) { spin.current(-dx * 0.45); setTurned(true) }
  }
  const onUp = () => { drag.current = null }
  const pick = (id: ConfigView) => { setAngle((a) => ({ id, n: a.n + 1 })); setTurned(false) }

  const swatch = (on: boolean, color: string, name: string, price: number, onClick: () => void) => (
    <button key={name} type="button" className="swatch" aria-pressed={on} onClick={onClick}>
      <i style={{ background: color }} /><span>{name}<small>{plus(price)}</small></span>
    </button>
  )

  return (
    <section id="configurator" className="config" aria-labelledby="h-config">
      <div className="config__stage">
        <h2 id="h-config" className="display">Spec your M4.</h2>
        <div ref={view} className={`config__view${live ? ' is-live' : ''}`}
          onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp}>
          {/* a still of the 3D car stands in while it loads; the drawing is only for browsers without WebGL */}
          {failed ? (
            <Profile paint={paintHex} wheel={WHEELS.find((w) => w.id === cfg.wheel)!.color}
              caliper={CALIPERS.find((c) => c.id === cfg.caliper)!.color} carbon={cfg.packs.includes('carbon')} />
          ) : (
            <img className="config__poster" src={`${import.meta.env.BASE_URL}media/config-${cfg.paint}.webp`} alt="" loading="lazy" decoding="async" />
          )}
          {near && !failed && (
            // outside the canvas too: a chunk that will not load, or a canvas that cannot start, leaves the drawing
            <FailGuard onError={onFail}>
              <Suspense fallback={null}>
                <ConfigStage look={{ paint: cfg.paint, wheel: cfg.wheel, caliper: cfg.caliper, seat: cfg.seat, carbon: cfg.packs.includes('carbon') }} view={angle.id} shot={angle.n} instant={reduced} spin={spin} onReady={onLive} onError={onFail} />
              </Suspense>
            </FailGuard>
          )}
        </div>
        {/* kept in the layout while the car loads, so the still and the live car sit in the same place */}
        {!failed && (
          <div className={`config__angles${live ? '' : ' is-waiting'}`} role="group" aria-label="View the car from" inert={!live}>
            {ANGLES.map((a) => (
              <button key={a.id} type="button" className="view" aria-pressed={!turned && angle.id === a.id} onClick={() => pick(a.id)}>{a.name}</button>
            ))}
            <span className="config__hint">Drag the car to turn it</span>
          </div>
        )}
      </div>

      <div className="config__panel">
        <fieldset>
          <legend>Exterior paint</legend>
          <div className="row">{PAINTS.map((p) => swatch(cfg.paint === p.id, p.swatch, p.name, PAINT_PRICE[p.id], () => set({ paint: p.id })))}</div>
        </fieldset>
        <fieldset>
          <legend>Wheels</legend>
          <div className="row">{WHEELS.map((w) => swatch(cfg.wheel === w.id, w.color, w.name, w.price, () => set({ wheel: w.id })))}</div>
        </fieldset>
        <fieldset className="config__seats">
          <legend>Upholstery</legend>
          <div className="row">{UPHOLSTERY.map((u) => swatch(cfg.seat === u.id, u.swatch, u.name, u.price, () => set({ seat: u.id })))}</div>
          <Seat seat={cfg.seat} load={near || failed} />
        </fieldset>
        <fieldset>
          <legend>Brake calipers</legend>
          <div className="row">{CALIPERS.map((c) => swatch(cfg.caliper === c.id, c.color, c.name, c.price, () => set({ caliper: c.id })))}</div>
        </fieldset>
        <fieldset>
          <legend>Packages</legend>
          {PACKS.map((k) => (
            <label key={k.id} className="pack">
              <input type="checkbox" checked={cfg.packs.includes(k.id)} onChange={() => togglePack(k.id)} />
              <span><strong>{k.name}</strong><small>{k.note}</small></span>
              <em>+{usd(k.price)}</em>
            </label>
          ))}
        </fieldset>

        <div className="summary">
          <h3>Your build</h3>
          <ul>{list.map((l) => <li key={l.label}><span>{l.label}</span><span>{l.value ? usd(l.value) : 'Included'}</span></li>)}</ul>
          <p className="source">Demonstration pricing for this concept. These are not BMW’s prices; check with a dealer.</p>
          <p className="summary__total"><span>Estimated total</span><strong>{usd(total)}</strong></p>
          <div className="summary__actions">
            <button type="button" className="btn" onClick={() => window.print()}>Print summary</button>
            <button type="button" className="btn" onClick={reset}>Reset to standard</button>
          </div>
        </div>

        <div className="config__bar">
          <p className="config__total" aria-live="polite">
            <span>Estimated total <b className="tag">Demo price</b></span>
            <strong>{usd(total)}</strong>
            {delta && <em key={delta.key} className={delta.n > 0 ? 'up' : 'down'}>{delta.n > 0 ? '+' : '−'}{usd(Math.abs(delta.n))}</em>}
          </p>
          <button type="button" className="btn btn--solid magnetic" onClick={save}>Save &amp; share</button>
          {saved && (
            <div className="share" role="status">
              <p>{saved.note}</p>
              <div className="share__row">
                <input readOnly value={saved.url} aria-label="Link to this build" onFocus={(e) => e.currentTarget.select()} />
                <button type="button" className="btn" onClick={() => navigator.clipboard?.writeText(saved.url).then(() => setSaved({ ...saved, note: 'Link copied.' }), () => {})}>Copy</button>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  )
}
