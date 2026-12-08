import { useRef } from 'react'
import { gsap, ScrollTrigger, useGSAP } from '../lib/motion'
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
  { value: SPECS.topSpeed, unit: 'mph', label: 'Top speed', note: `Limited. ${SPECS.topSpeedPack} mph with the M Driver’s Package.` },
]

/** Speed through the run as a share of 60 mph: quickest off the line, easing as the gears get longer. */
const pace = (x: number) => 1 - Math.pow(1 - x, 1.8)

export function Performance({ reduced }: { reduced: boolean }) {
  const root = useRef<HTMLElement>(null)
  const runRef = useRef<() => void>(() => {})

  useGSAP(() => {
    const nums = gsap.utils.toArray<HTMLElement>('[data-count]', root.current)
    const clock = root.current!.querySelector<HTMLElement>('[data-clock]')!
    const speed = root.current!.querySelector<HTMLElement>('[data-speed]')!
    const fill = root.current!.querySelector<HTMLElement>('[data-fill]')!
    const show = (t: number) => {
      const v = 60 * pace(t / SPECS.zeroSixty)
      clock.textContent = t.toFixed(1)
      speed.textContent = String(Math.round(v))
      fill.style.transform = `scaleX(${v / 60})`
    }
    const finish = () => {
      nums.forEach((n) => { n.textContent = Number(n.dataset.count).toFixed(Number(n.dataset.digits ?? 0)) })
      show(SPECS.zeroSixty)
    }
    // the run takes exactly as long as the car does: 3.4 real seconds
    const run = () => {
      const o = { t: 0 }
      show(0)
      gsap.to(o, { t: SPECS.zeroSixty, duration: SPECS.zeroSixty, ease: 'none', overwrite: true, onUpdate: () => show(o.t) })
    }
    runRef.current = reduced ? () => show(SPECS.zeroSixty) : run
    if (reduced) { finish(); return }
    show(0)
    const tl = gsap.timeline({ scrollTrigger: { trigger: root.current, start: 'top 62%', once: true } })
    nums.forEach((n, i) => {
      const o = { v: 0 }
      const to = Number(n.dataset.count)
      const digits = Number(n.dataset.digits ?? 0)
      tl.to(o, { v: to, duration: 1.8, ease: 'power3.out', onUpdate: () => { n.textContent = o.v.toFixed(digits) } }, i * 0.12)
    })
    ScrollTrigger.create({ trigger: '.run', start: 'top 75%', once: true, onEnter: run })
    gsap.from('[data-rise]', { opacity: 0, y: 40, duration: 1.1, stagger: 0.08, scrollTrigger: { trigger: root.current, start: 'top 70%', once: true } })
  }, { scope: root, dependencies: [reduced] })

  return (
    <section id="performance" ref={root} className="perf" aria-labelledby="h-perf">
      <div className="perf__head">
        <h2 id="h-perf" className="display" data-rise>Twin turbos.<br />Six in a row.</h2>
      </div>

      <dl className="perf__stats">
        {STATS.map((s) => (
          <div key={s.label} className="stat" data-rise>
            <dt>{s.label}</dt>
            <dd><span data-count={s.value} data-digits={s.digits ?? 0}>{s.value}</span><small>{s.unit}</small></dd>
            {s.note && <dd className="stat__note">{s.note}</dd>}
          </div>
        ))}
      </dl>

      <figure className="run" data-rise>
        <figcaption>Standstill to 60 mph, in real time</figcaption>
        <div className="run__read">
          <p className="run__clock"><span data-clock>0.0</span><small>s</small></p>
          <p className="run__speed"><span data-speed>0</span><small>mph</small></p>
        </div>
        <div className="run__track" aria-hidden="true">
          <i data-fill />
          <ol><li>0</li><li>20</li><li>40</li><li>60</li></ol>
        </div>
        <button type="button" className="btn" onClick={() => runRef.current()}>Run it again</button>
      </figure>

      <dl className="perf__drive" data-rise>
        <div><dt>Engine</dt><dd>{SPECS.engine}</dd></div>
        <div><dt>Transmission</dt><dd>{SPECS.transmission}</dd></div>
        <div><dt>Drivetrain</dt><dd>{SPECS.drivetrain}</dd></div>
      </dl>
      <p className="source">
        Figures for the {SPEC_SOURCE.model}, from the <a href={SPEC_SOURCE.url}>{SPEC_SOURCE.name}</a>. The run is paced to the published 0–60 time; the curve in between is illustrative.
      </p>
    </section>
  )
}
