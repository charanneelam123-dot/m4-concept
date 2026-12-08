import { useEffect, useRef } from 'react'
import { gsap } from '../lib/motion'

/**
 * Desktop only (fine pointer, motion allowed): a small ring that follows the pointer and grows over controls,
 * and buttons marked `.magnetic` lean towards it. The system cursor stays visible.
 */
export function Cursor({ reduced }: { reduced: boolean }) {
  const ring = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (reduced || !window.matchMedia('(hover: hover) and (pointer: fine)').matches) return
    const el = ring.current!
    el.style.display = 'block'
    el.style.opacity = '0' // hidden until the pointer first moves, so it never sits in the corner
    let shown = false
    const x = gsap.quickTo(el, 'x', { duration: 0.35, ease: 'power3.out' })
    const y = gsap.quickTo(el, 'y', { duration: 0.35, ease: 'power3.out' })
    let pulled: HTMLElement | null = null

    const move = (e: PointerEvent) => {
      x(e.clientX); y(e.clientY)
      if (!shown) { shown = true; gsap.set(el, { x: e.clientX, y: e.clientY }); el.style.opacity = '1' }
      const t = (e.target as HTMLElement).closest<HTMLElement>('a, button, input, label, [role="slider"]')
      el.classList.toggle('is-hover', !!t)
      const m = (e.target as HTMLElement).closest<HTMLElement>('.magnetic')
      if (pulled && pulled !== m) { gsap.to(pulled, { x: 0, y: 0, duration: 0.5, ease: 'elastic.out(1, 0.5)' }); pulled = null }
      if (m && !m.hasAttribute('disabled')) {
        const r = m.getBoundingClientRect()
        gsap.to(m, { x: (e.clientX - r.left - r.width / 2) * 0.22, y: (e.clientY - r.top - r.height / 2) * 0.3, duration: 0.4, ease: 'power3.out' })
        pulled = m
      }
    }
    const leave = () => { el.style.opacity = '0' }
    const enter = () => { el.style.opacity = '1' }
    window.addEventListener('pointermove', move)
    document.addEventListener('pointerleave', leave)
    document.addEventListener('pointerenter', enter)
    return () => {
      window.removeEventListener('pointermove', move)
      document.removeEventListener('pointerleave', leave)
      document.removeEventListener('pointerenter', enter)
      el.style.display = 'none'
    }
  }, [reduced])

  return <div ref={ring} className="cursor" aria-hidden="true" />
}
