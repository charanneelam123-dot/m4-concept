import { useEffect, useState } from 'react'

export const LINKS = [
  { id: 'collection', label: 'Models' },
  { id: 'performance', label: 'Performance' },
  { id: 'interior', label: 'Interior' },
  { id: 'configurator', label: 'Configurator' },
  { id: 'explore', label: 'Explore' },
]
/** Links handled inside the 3D film still need a real target, for new tabs and before the scripts run. */
const ANCHOR: Record<string, string> = { explore: 'studio', machine: 'form' }

export function Nav({ go }: { go: (id: string) => void }) {
  const [solid, setSolid] = useState(false)
  const [open, setOpen] = useState(false)

  useEffect(() => {
    const on = () => setSolid(window.scrollY > window.innerHeight * 0.6)
    on()
    window.addEventListener('scroll', on, { passive: true })
    return () => window.removeEventListener('scroll', on)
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
    <header className={`nav${solid ? ' is-solid' : ''}${open ? ' is-open' : ''}`}>
      <a className="nav__home" href="#top" onClick={link('top')} aria-label="M4 Competition, back to the start">
        <span className="stripes" aria-hidden="true"><i /><i /><i /></span>
        <span>M4 <b>Competition</b></span>
      </a>
      <nav id="menu" aria-label="Main">
        {LINKS.map((l) => <a key={l.id} href={`#${ANCHOR[l.id] ?? l.id}`} onClick={link(l.id)}>{l.label}</a>)}
      </nav>
      <button type="button" className="nav__toggle" aria-expanded={open} aria-controls="menu" onClick={() => setOpen(!open)}>
        <span className="sr-only">{open ? 'Close menu' : 'Open menu'}</span>
        <i aria-hidden="true" /><i aria-hidden="true" />
      </button>
    </header>
  )
}
