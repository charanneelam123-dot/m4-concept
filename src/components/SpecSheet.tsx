/**
 * Technical data, grouped the way a brochure's last pages are. Every figure comes from the official source named
 * under the table (config/specs.ts), and rows the source does not state are left out rather than guessed.
 */
import { useState } from 'react'
import { SPEC_SHEET, SPEC_SHEET_SOURCES } from '../config/specs'

export function SpecSheet() {
  const [metric, setMetric] = useState(false)
  return (
    <section id="specs" className="specs" aria-labelledby="h-specs">
      <div className="specs__head">
        <h2 id="h-specs" className="display">Every number.</h2>
        <div className="specs__units" role="group" aria-label="Units">
          <button type="button" className="view" aria-pressed={!metric} onClick={() => setMetric(false)}>US</button>
          <button type="button" className="view" aria-pressed={metric} onClick={() => setMetric(true)}>Metric</button>
        </div>
      </div>
      <div className="specs__grid">
        {SPEC_SHEET.map((g) => (
          <div key={g.group} className="specs__group">
            <h3>{g.group}</h3>
            <dl>
              {g.rows.map((r) => (
                <div key={r.label}>
                  <dt>{r.label}</dt>
                  <dd>{metric && r.metric ? r.metric : r.us}</dd>
                </div>
              ))}
            </dl>
          </div>
        ))}
      </div>
      <p className="source">
        {SPEC_SHEET_SOURCES.map((s, i) => (
          <span key={s.url}>{i ? '; ' : 'Sources: '}<a href={s.url}>{s.name}</a></span>
        ))}. Figures for the US-market car. Metric values are converted from them. Rows marked MY2022 come from BMW's 2022 releases for the same car.
      </p>
    </section>
  )
}
