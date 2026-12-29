import { useRef } from 'react'
import gsap from 'gsap'
import { useGSAP } from '@gsap/react'

gsap.registerPlugin(useGSAP)

/* ── Cursor ──────────────────────────────────────────────── */
// The dot is drawn at the size it grows to and shrunk, so the grown circle stays crisp
const RING = 54
const DOT = 5 / RING

export default function SpotlightCursor() {
  const ref = useRef(null)
  const dotRef = useRef(null)
  const arrowRef = useRef(null)
  useGSAP((_, contextSafe) => {
    if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return
    const xTo = gsap.quickTo(ref.current, 'x', { duration: 0.18, ease: 'power3.out' })
    const yTo = gsap.quickTo(ref.current, 'y', { duration: 0.18, ease: 'power3.out' })
    gsap.set(dotRef.current, { scale: DOT })
    let first = true, over = null
    const move = contextSafe(e => {
      if (first) { first = false; gsap.set(ref.current, { x: e.clientX, y: e.clientY, opacity: 1 }) }
      xTo(e.clientX); yTo(e.clientY)
      const state = e.target.closest?.('a:not(.home-card), button') || document.body.dataset.sceneHot ? 'link' : e.target.closest?.('.home-card') ? 'project' : null
      if (state === over) return
      over = state
      // Over a project the dot swells into a circle that inverts what is under it, and an arrow is cut out of it
      const big = state === 'project'
      gsap.to(dotRef.current, {
        scale: big ? 1 : state === 'link' ? DOT * 3 : DOT,
        duration: big ? 0.55 : 0.35, ease: big ? 'expo.out' : 'power3.out', overwrite: 'auto',
      })
      gsap.to(arrowRef.current, big
        ? { scale: 1, rotation: 0, opacity: 1, duration: 0.5, delay: 0.06, ease: 'expo.out', overwrite: 'auto' }
        : { scale: 0.4, rotation: -45, opacity: 0, duration: 0.18, ease: 'power2.out', overwrite: 'auto' })
    })
    window.addEventListener('mousemove', move, { passive: true })
    return () => window.removeEventListener('mousemove', move)
  }, { scope: ref })
  return (
    // Difference blending turns the circle into the negative of the card beneath; the arrow, drawn black, leaves the card as it is
    <div ref={ref} style={{ position: 'fixed', top: 0, left: 0, opacity: 0, pointerEvents: 'none', zIndex: 50, willChange: 'transform', mixBlendMode: 'difference' }}>
      <div ref={dotRef} style={{
        position: 'absolute', left: -RING / 2, top: -RING / 2, width: RING, height: RING, borderRadius: '50%', background: '#fff',
      }} />
      <svg ref={arrowRef} width="19" height="19" viewBox="0 0 24 24" fill="none" aria-hidden style={{
        position: 'absolute', left: -9.5, top: -9.5, opacity: 0, transform: 'scale(0.4) rotate(-45deg)',
      }}>
        <path d="M7 17L17 7M8.5 7H17V15.5" stroke="#000" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </div>
  )
}
