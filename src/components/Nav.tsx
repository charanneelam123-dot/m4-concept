import { useEffect, useRef, useState } from 'react'

/** In page order. `machine` and `explore` live inside the 3D film. */
export const LINKS = [
  { id: 'machine', label: 'Design', section: '.film' },
  { id: 'performance', label: 'Performance', section: '#performance' },
  { id: 'interior', label: 'Interior', section: '#interior' },
  { id: 'engine', label: 'Sound', section: '#engine' },
  { id: 'specs', label: 'Specs', section: '#specs' },
  { id: 'collection', label: 'M range', section: '#collection' },
]
/** Links handled inside the 3D film still need a real target, for new tabs and before the scripts run. */
const ANCHOR: Record<string, string> = { explore: 'studio', machine: 'form' }

export function Nav({ go }: { go: (id: string) => void }) {
  const [solid, setSolid] = useState(false)
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState('')
  const bar = useRef<HTMLElement>(null)

  // one passive scroll listener: the bar's backdrop, the reading progress and the section you are in
  useEffect(() => {
    let frame = 0
    const on = () => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(() => {
        const y = window.scrollY
        const h = window.innerHeight
        setSolid(y > h * 0.6)
        const max = document.documentElement.scrollHeight - h
        bar.current?.style.setProperty('--progress', String(max > 0 ? y / max : 0))
        let here = ''
        for (const l of [...LINKS, { id: 'configurator', section: '#configurator' }]) {
          const el = document.querySelector(l.section)
          if (el && el.getBoundingClientRect().top <= h * 0.4) here = l.id
        }
        const fin = document.getElementById('finale')
        if (fin && fin.getBoundingClientRect().top <= h * 0.4) here = ''
        setActive(here)
      })
    }
    on()
    window.addEventListener('scroll', on, { passive: true })
    window.addEventListener('resize', on, { passive: true })
    return () => { cancelAnimationFrame(frame); window.removeEventListener('scroll', on); window.removeEventListener('resize', on) }
  }, [])
  useEffect(() => {
    if (!open) return
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false) }
    document.addEventListener('keydown', key)
    document.body.style.overflow = 'hidden'
    return () => { document.removeEventListener('keydown', key); document.body.style.overflow = '' }
  }, [open])

  const link = (id: string) => (e: React.MouseEvent) => { e.preventDefault(); setOpen(false); go(id) }

  return (
    <header ref={bar} className={`nav${solid ? ' is-solid' : ''}${open ? ' is-open' : ''}`}>
      <a className="nav__home" href="#top" onClick={link('top')} aria-label="M4 Competition, back to the start">
        <span className="stripes" aria-hidden="true"><i /><i /><i /></span>
        <span>M4 <b>Competition</b></span>
      </a>
      <span className="nav__tag" title="Not affiliated with, or endorsed by, BMW AG">Independent concept</span>
      <nav id="menu" aria-label="Main">
        {LINKS.map((l) => (
          <a key={l.id} href={`#${ANCHOR[l.id] ?? l.id}`} onClick={link(l.id)} aria-current={active === l.id ? 'location' : undefined}>{l.label}</a>
        ))}
        <a className="nav__cta" href="#configurator" onClick={link('configurator')} aria-current={active === 'configurator' ? 'location' : undefined}>Configure</a>
      </nav>
      <button type="button" className="nav__toggle" aria-expanded={open} aria-controls="menu" onClick={() => setOpen(!open)}>
        <span className="sr-only">{open ? 'Close menu' : 'Open menu'}</span>
        <i aria-hidden="true" /><i aria-hidden="true" />
      </button>
      <span className="nav__progress" aria-hidden="true" />
    </header>
  )
}
