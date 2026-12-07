import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react'
import { PAINTS, type PaintId } from '../film/rig'
import { FailGuard, webgl } from '../film/FailGuard'
import type { ConfigView } from '../film/ConfigStage'

// the site's own 3D car, loaded only when the configurator comes near
const ConfigStage = lazy(() => import('../film/ConfigStage'))
// the view names live here too, so the buttons render before the 3D code has loaded
const ANGLES: { id: ConfigView; name: string }[] = [{ id: 'side', name: 'Side' }, { id: 'front34', name: 'Front ¾' }, { id: 'front', name: 'Front' }, { id: 'rear', name: 'Rear' }]

/** Demonstration pricing only. These are not BMW's prices. */
const BASE = 90000
const PAINT_PRICE: Record<PaintId, number> = { black: 0, blue: 750, silver: 750, red: 1950 }
const WHEELS = [
  { id: 'dark', name: 'Double-spoke, dark grey', price: 0, color: '#2e3034' },
  { id: 'bronze', name: 'Forged, gold bronze', price: 1500, color: '#8a6a3a' },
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
const usd = (n: number) => n.toLocaleString('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 })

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

export function Configurator({ paint, onPaint, go, reduced }: { paint: PaintId; onPaint: (p: PaintId) => void; go: (id: string) => void; reduced: boolean }) {
  const [angle, setAngle] = useState<ConfigView>('side')
  const [cfg, setCfg] = useState<Config>(() => ({ ...read() }))
  const [saved, setSaved] = useState('')

  // the 3D car follows the configurator's paint, and the configurator follows the studio's
  useEffect(() => { onPaint(cfg.paint) }, []) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (paint !== cfg.paint) setCfg((c) => ({ ...c, paint })) }, [paint]) // eslint-disable-line react-hooks/exhaustive-deps

  const set = (patch: Partial<Config>) => {
    setCfg((c) => ({ ...c, ...patch }))
    if (patch.paint) onPaint(patch.paint)
    setSaved('')
  }
  const togglePack = (id: string) => set({ packs: cfg.packs.includes(id) ? cfg.packs.filter((p) => p !== id) : [...cfg.packs, id] })

  const lines = useMemo(() => {
    const p = PAINTS.find((x) => x.id === cfg.paint)!
    const w = WHEELS.find((x) => x.id === cfg.wheel)!
    const s = UPHOLSTERY.find((x) => x.id === cfg.seat)!
    const c = CALIPERS.find((x) => x.id === cfg.caliper)!
    return [
      { label: 'M4 Competition xDrive Coupé', value: BASE },
      { label: `Paint: ${p.name}`, value: PAINT_PRICE[p.id] },
      { label: `Wheels: ${w.name}`, value: w.price },
      { label: `Upholstery: ${s.name}`, value: s.price },
      { label: `Brake calipers: ${c.name}`, value: c.price },
      ...PACKS.filter((k) => cfg.packs.includes(k.id)).map((k) => ({ label: k.name, value: k.price })),
    ]
  }, [cfg])
  const total = lines.reduce((a, l) => a + l.value, 0)

  const save = async () => {
    const json = JSON.stringify(cfg)
    try { localStorage.setItem(KEY, json) } catch { /* storage off */ }
    const url = `${location.origin}${location.pathname}#build=${btoa(json)}`
    try { await navigator.clipboard.writeText(url); setSaved('Saved on this device. Link copied.') }
    catch { setSaved('Saved on this device.') }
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
    }, { rootMargin: '600px 0px' })
    io.observe(view.current!)
    return () => io.disconnect()
  }, [])
  const onLive = useMemo(() => () => setLive(true), [])
  const onFail = useMemo(() => () => { setFailed(true); setLive(false) }, [])

  return (
    <section id="configurator" className="config" aria-labelledby="h-config">
      <div className="config__stage">
        <p className="eyebrow">Configurator</p>
        <h2 id="h-config" className="display">Make it yours.</h2>
        <div ref={view} className={`config__view${live ? ' is-live' : ''}`}>
          {/* the drawing stands in until the 3D car is ready, and stays if WebGL is not available */}
          <Profile paint={paintHex} wheel={WHEELS.find((w) => w.id === cfg.wheel)!.color}
            caliper={CALIPERS.find((c) => c.id === cfg.caliper)!.color} carbon={cfg.packs.includes('carbon')} />
          {near && !failed && (
            // outside the canvas too: a chunk that will not load, or a canvas that cannot start, leaves the drawing
            <FailGuard onError={onFail}>
              <Suspense fallback={null}>
                <ConfigStage look={{ paint: cfg.paint, wheel: cfg.wheel, caliper: cfg.caliper, seat: cfg.seat, carbon: cfg.packs.includes('carbon') }} view={angle} instant={reduced} onReady={onLive} onError={onFail} />
              </Suspense>
            </FailGuard>
          )}
        </div>
        {live && (
          <div className="config__angles" role="group" aria-label="View the car from">
            {ANGLES.map((a) => (
              <button key={a.id} type="button" className="view" aria-pressed={angle === a.id} onClick={() => setAngle(a.id)}>{a.name}</button>
            ))}
          </div>
        )}
        <button type="button" className="btn magnetic" onClick={() => go('explore')}>See the paint on the 3D car</button>
      </div>

      <div className="config__panel">
        <fieldset>
          <legend>Exterior paint</legend>
          <div className="row">
            {PAINTS.map((p) => (
              <button key={p.id} type="button" className="swatch" aria-pressed={cfg.paint === p.id} onClick={() => set({ paint: p.id })}>
                <i style={{ background: p.swatch }} />{p.name}
              </button>
            ))}
          </div>
        </fieldset>
        <fieldset>
          <legend>Wheels</legend>
          <div className="row">
            {WHEELS.map((w) => (
              <button key={w.id} type="button" className="swatch" aria-pressed={cfg.wheel === w.id} onClick={() => set({ wheel: w.id })}>
                <i style={{ background: w.color }} />{w.name}
              </button>
            ))}
          </div>
        </fieldset>
        <fieldset>
          <legend>Upholstery</legend>
          <div className="row">
            {UPHOLSTERY.map((u) => (
              <button key={u.id} type="button" className="swatch" aria-pressed={cfg.seat === u.id} onClick={() => set({ seat: u.id })}>
                <i style={{ background: u.swatch }} />{u.name}
              </button>
            ))}
          </div>
        </fieldset>
        <fieldset>
          <legend>Brake calipers</legend>
          <div className="row">
            {CALIPERS.map((c) => (
              <button key={c.id} type="button" className="swatch" aria-pressed={cfg.caliper === c.id} onClick={() => set({ caliper: c.id })}>
                <i style={{ background: c.color }} />{c.name}
              </button>
            ))}
          </div>
        </fieldset>
        <fieldset>
          <legend>Packages</legend>
          {PACKS.map((k) => (
            <label key={k.id} className="pack">
              <input type="checkbox" checked={cfg.packs.includes(k.id)} onChange={() => togglePack(k.id)} />
              <span><strong>{k.name}</strong><small>{k.note}</small></span>
              <em>{usd(k.price)}</em>
            </label>
          ))}
        </fieldset>

        <div className="summary" aria-live="polite">
          <h3>Your build</h3>
          <ul>{lines.map((l) => <li key={l.label}><span>{l.label}</span><span>{l.value ? usd(l.value) : 'Included'}</span></li>)}</ul>
          <p className="summary__total"><span>Estimated total</span><strong>{usd(total)}</strong></p>
          <p className="source">Demonstration pricing for this concept. These are not BMW’s prices; check with a dealer.</p>
          <div className="summary__actions">
            <button type="button" className="btn btn--solid magnetic" onClick={save}>Save configuration</button>
            <button type="button" className="btn" onClick={reset}>Reset</button>
          </div>
          <p className="saved" role="status">{saved}</p>
        </div>
      </div>
    </section>
  )
}
