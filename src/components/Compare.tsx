/**
 * Two cars from the M range side by side. The bars are drawn to the largest figure in the range, so the comparison
 * reads at a glance; the faster or stronger figure in each row is set in white.
 */
import { useState } from 'react'
import { MODELS, type Model } from '../config/models'

const MAX_HP = Math.max(...MODELS.map((m) => m.hp))
const MAX_TQ = Math.max(...MODELS.map((m) => m.torque))

type Row = { label: string; value: (m: Model) => string; n?: (m: Model) => number | undefined; max?: number; lower?: boolean }
const ROWS: Row[] = [
  { label: 'Power', value: (m) => `${m.hp} hp`, n: (m) => m.hp, max: MAX_HP },
  { label: 'Torque', value: (m) => `${m.torque} lb-ft`, n: (m) => m.torque, max: MAX_TQ },
  { label: '0–60 mph', value: (m) => (m.zero ? `${m.zero.toFixed(1)} s` : 'Not stated'), n: (m) => m.zero, lower: true },
  { label: 'Engine', value: (m) => m.engine },
  { label: 'Drive', value: (m) => (m.drive === 'AWD' ? 'M xDrive, all-wheel' : 'Rear-wheel') },
  { label: 'Body', value: (m) => m.body },
  { label: 'Model year', value: (m) => `${m.year} (${m.code})` },
]

function Pick({ id, label, value, other, onChange }: { id: string; label: string; value: string; other: string; onChange: (v: string) => void }) {
  return (
    <div className="compare__pick">
      <label htmlFor={id}>{label}</label>
      <select id={id} value={value} onChange={(e) => onChange(e.target.value)}>
        {MODELS.map((m) => <option key={m.code} value={m.code} disabled={m.code === other}>{m.name}</option>)}
      </select>
    </div>
  )
}

export function Compare() {
  const [a, setA] = useState('G82')
  const [b, setB] = useState('F90')
  const pair = [MODELS.find((m) => m.code === a)!, MODELS.find((m) => m.code === b)!]

  return (
    <section id="compare" className="compare" aria-labelledby="h-compare">
      <h2 id="h-compare" className="display">Pick two.</h2>
      <div className="compare__picks">
        <Pick id="cmp-a" label="First car" value={a} other={b} onChange={setA} />
        <Pick id="cmp-b" label="Second car" value={b} other={a} onChange={setB} />
      </div>
      <table className="compare__table">
        <caption className="sr-only">{pair[0].name} compared with {pair[1].name}</caption>
        <thead>
          <tr><th scope="col"><span className="sr-only">Figure</span></th>{pair.map((m) => <th key={m.code} scope="col">{m.name}</th>)}</tr>
        </thead>
        <tbody>
          {ROWS.map((r) => {
            const ns = r.n ? pair.map(r.n) : []
            const both = ns.length === 2 && ns.every((x) => x !== undefined)
            const best = both && ns[0] !== ns[1] ? (r.lower ? Math.min(...(ns as number[])) : Math.max(...(ns as number[]))) : undefined
            return (
              <tr key={r.label}>
                <th scope="row">{r.label}</th>
                {pair.map((m, i) => (
                  <td key={m.code} className={best !== undefined && ns[i] === best ? 'is-best' : undefined}>
                    {r.value(m)}
                    {r.max && <span className="compare__bar" aria-hidden="true"><i style={{ width: `${(ns[i]! / r.max) * 100}%` }} /></span>}
                  </td>
                ))}
              </tr>
            )
          })}
        </tbody>
      </table>
      <p className="source">
        Sources: BMW Group US press releases for{' '}
        {pair.map((m, i) => <span key={m.code}>{i ? ' and ' : ''}<a href={m.source}>{m.name} ({m.year})</a></span>)}.
      </p>
    </section>
  )
}
