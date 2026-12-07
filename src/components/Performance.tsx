import { useRef } from 'react'
import { gsap, useGSAP } from '../lib/motion'
import { SPECS, SPEC_SOURCE } from '../config/specs'

const START = 135 // gauge sweep, degrees, clockwise from the positive x axis
const SWEEP = 270

function arc(r: number, from: number, to: number) {
  const p = (a: number) => {
    const rad = ((START + a) * Math.PI) / 180
    return `${(100 + r * Math.cos(rad)).toFixed(2)} ${(100 + r * Math.sin(rad)).toFixed(2)}`
  }
  const large = to - from > 180 ? 1 : 0
  return `M ${p(from)} A ${r} ${r} 0 ${large} 1 ${p(to)}`
}

/** A dial with ticks, a value arc and a needle. `value` is written by GSAP through data attributes. */
export function Gauge({ id, max, major, redFrom, unit, label }: { id: string; max: number; major: number; redFrom?: number; unit: string; label: string }) {
  const ticks = []
  for (let v = 0; v <= max; v += major / 2) {
    const a = ((START + (v / max) * SWEEP) * Math.PI) / 180
    const big = v % major === 0
    const r0 = big ? 78 : 82
    ticks.push(
      <line key={v} x1={100 + r0 * Math.cos(a)} y1={100 + r0 * Math.sin(a)} x2={100 + 88 * Math.cos(a)} y2={100 + 88 * Math.sin(a)}
        className={redFrom !== undefined && v >= redFrom ? 'tick tick--red' : big ? 'tick tick--big' : 'tick'} />,
    )
    if (big) {
      ticks.push(
        <text key={`t${v}`} x={100 + 66 * Math.cos(a)} y={100 + 66 * Math.sin(a) + 3.5} className="tick-label">
          {unit === 'rpm' ? v / 1000 : v}
        </text>,
      )
    }
  }
  return (
    <figure className="gauge" data-gauge={id}>
      <svg viewBox="0 0 200 200" role="img" aria-label={label}>
        <path d={arc(92, 0, SWEEP)} className="gauge__track" />
        {redFrom !== undefined && <path d={arc(92, (redFrom / max) * SWEEP, SWEEP)} className="gauge__red" />}
        <path d={arc(92, 0, SWEEP)} className="gauge__value" pathLength={1} data-arc />
        {ticks}
        <g data-needle style={{ transformOrigin: '100px 100px' }}>
          <line x1="100" y1="100" x2="100" y2="30" className="gauge__needle" transform={`rotate(${START + 90} 100 100)`} />
        </g>
        <circle cx="100" cy="100" r="5" className="gauge__hub" />
        <text x="100" y="146" className="gauge__readout" data-readout>0</text>
        <text x="100" y="160" className="gauge__unit">{unit}</text>
      </svg>
    </figure>
  )
}

/** Moves a gauge to `value` (0..max). Used by the performance section and the engine section. */
export function setGauge(root: Element, max: number, value: number, digits = 0) {
  const f = Math.max(0, Math.min(1, value / max))
  const needle = root.querySelector<SVGGElement>('[data-needle]')
  const arcEl = root.querySelector<SVGPathElement>('[data-arc]')
  const read = root.querySelector('[data-readout]')
  if (needle) needle.style.transform = `rotate(${f * SWEEP}deg)`
  if (arcEl) arcEl.style.strokeDasharray = `${f} 1`
  if (read) read.textContent = value.toFixed(digits)
}

const STATS = [
  { value: SPECS.hp, unit: 'hp', label: 'Horsepower' },
  { value: SPECS.torque, unit: 'lb-ft', label: 'Torque' },
  { value: SPECS.zeroSixty, unit: 's', label: '0–60 mph', digits: 1 },
  { value: SPECS.topSpeed, unit: 'mph', label: `Top speed, limited (${SPECS.topSpeedPack} mph with M Driver’s Package)` },
]

export function Performance({ reduced }: { reduced: boolean }) {
  const root = useRef<HTMLElement>(null)

  useGSAP(() => {
    const nums = gsap.utils.toArray<HTMLElement>('[data-count]', root.current)
    const speedo = root.current!.querySelector('[data-gauge="speed"]')!
    const tacho = root.current!.querySelector('[data-gauge="rpm"]')!
    const finish = () => {
      nums.forEach((n) => { n.textContent = Number(n.dataset.count).toFixed(Number(n.dataset.digits ?? 0)) })
      setGauge(speedo, 200, SPECS.topSpeed)
      setGauge(tacho, 8000, 7200)
    }
    if (reduced) { finish(); return }
    setGauge(speedo, 200, 0)
    setGauge(tacho, 8000, 0)
    const tl = gsap.timeline({ scrollTrigger: { trigger: root.current, start: 'top 62%', once: true } })
    nums.forEach((n, i) => {
      const o = { v: 0 }
      const to = Number(n.dataset.count)
      const digits = Number(n.dataset.digits ?? 0)
      tl.to(o, { v: to, duration: 1.8, ease: 'power3.out', onUpdate: () => { n.textContent = o.v.toFixed(digits) } }, i * 0.12)
    })
    const s = { v: 0 }
    tl.to(s, { v: SPECS.topSpeed, duration: 2.2, ease: 'power2.inOut', onUpdate: () => setGauge(speedo, 200, s.v) }, 0.1)
    const r = { v: 0 }
    tl.to(r, { v: 7200, duration: 1.1, ease: 'power3.in', onUpdate: () => setGauge(tacho, 8000, r.v) }, 0.1)
      .to(r, { v: 4200, duration: 0.5, ease: 'power2.out', onUpdate: () => setGauge(tacho, 8000, r.v) })
      .to(r, { v: 7000, duration: 0.9, ease: 'power3.in', onUpdate: () => setGauge(tacho, 8000, r.v) })
    gsap.from('[data-rise]', { opacity: 0, y: 40, duration: 1.1, stagger: 0.08, scrollTrigger: { trigger: root.current, start: 'top 70%', once: true } })
  }, { scope: root, dependencies: [reduced] })

  return (
    <section id="performance" ref={root} className="perf" aria-labelledby="h-perf">
      <div className="perf__head">
        <p className="eyebrow" data-rise>Performance</p>
        <h2 id="h-perf" className="display" data-rise>Numbers that<br />mean business.</h2>
      </div>

      <div className="perf__dash">
        <Gauge id="speed" max={200} major={20} unit="mph" label={`Speedometer showing the ${SPECS.topSpeed} mph limited top speed`} />
        <dl className="perf__stats">
          {STATS.map((s) => (
            <div key={s.label} className="stat" data-rise>
              <dt>{s.label}</dt>
              <dd><span data-count={s.value} data-digits={s.digits ?? 0}>{s.value}</span><small>{s.unit}</small></dd>
            </div>
          ))}
        </dl>
        <Gauge id="rpm" max={8000} major={1000} redFrom={7200} unit="rpm" label="Tachometer sweeping to the 7,200 rpm redline" />
      </div>

      <dl className="perf__drive" data-rise>
        <div><dt>Engine</dt><dd>{SPECS.engine}</dd></div>
        <div><dt>Transmission</dt><dd>{SPECS.transmission}</dd></div>
        <div><dt>Drivetrain</dt><dd>{SPECS.drivetrain}</dd></div>
      </dl>
      <p className="source">
        Figures for the {SPEC_SOURCE.model}, from the <a href={SPEC_SOURCE.url}>{SPEC_SOURCE.name}</a>. The tachometer redline marking is illustrative.
      </p>
    </section>
  )
}
