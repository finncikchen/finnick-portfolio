import { useRef } from 'react'
import gsap from 'gsap'
import { useGSAP } from '@gsap/react'

gsap.registerPlugin(useGSAP)

const RING = 54

// The system pointer everywhere, except over a project: there a circle opens in its place
const CSS = `
.home-root{cursor:default}
body[data-scene-hot='1'] .home-root{cursor:pointer}
@media(hover:hover) and (pointer:fine){.home-root .home-card,.home-root .home-card *{cursor:none!important}}
`

export default function ProjectCursor() {
  const ref = useRef(null)
  const dotRef = useRef(null)
  const arrowRef = useRef(null)
  useGSAP((_, contextSafe) => {
    if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return
    const xTo = gsap.quickTo(ref.current, 'x', { duration: 0.18, ease: 'power3.out' })
    const yTo = gsap.quickTo(ref.current, 'y', { duration: 0.18, ease: 'power3.out' })
    let over = false, x = -1, y = -1
    const show = contextSafe(on => {
      if (on === over) return
      over = on
      gsap.to(dotRef.current, on
        ? { scale: 1, duration: 0.5, ease: 'expo.out', overwrite: 'auto' }
        : { scale: 0, duration: 0.18, ease: 'power2.out', overwrite: 'auto' })
      gsap.to(arrowRef.current, on
        ? { scale: 1, rotation: 0, opacity: 1, duration: 0.5, delay: 0.06, ease: 'expo.out', overwrite: 'auto' }
        : { scale: 0.4, rotation: -45, opacity: 0, duration: 0.12, ease: 'power2.out', overwrite: 'auto' })
    })
    const move = e => {
      x = e.clientX; y = e.clientY
      const on = !!e.target.closest?.('.home-card')
      // It opens where the pointer is, rather than flying in from where it last closed
      if (on && !over) { xTo(x, x); yTo(y, y) } else { xTo(x); yTo(y) }
      show(on)
    }
    // Scrolling slides projects under a pointer that has not moved
    const scroll = () => { if (x >= 0) show(!!document.elementFromPoint(x, y)?.closest('.home-card')) }
    const leave = () => { x = -1; show(false) }
    window.addEventListener('mousemove', move, { passive: true })
    window.addEventListener('scroll', scroll, { passive: true })
    document.documentElement.addEventListener('mouseleave', leave)
    return () => {
      window.removeEventListener('mousemove', move)
      window.removeEventListener('scroll', scroll)
      document.documentElement.removeEventListener('mouseleave', leave)
    }
  }, { scope: ref })
  return (
    <>
      <style>{CSS}</style>
      {/* Difference blending turns the circle into the negative of the card beneath; the arrow, drawn black, leaves the card as it is */}
      <div ref={ref} className="project-cursor" aria-hidden style={{ position: 'fixed', top: 0, left: 0, pointerEvents: 'none', zIndex: 50, willChange: 'transform', mixBlendMode: 'difference' }}>
        <div ref={dotRef} style={{
          position: 'absolute', left: -RING / 2, top: -RING / 2, width: RING, height: RING, borderRadius: '50%', background: '#fff', transform: 'scale(0)',
        }} />
        <svg ref={arrowRef} width="19" height="19" viewBox="0 0 24 24" fill="none" style={{
          position: 'absolute', left: -9.5, top: -9.5, opacity: 0, transform: 'scale(0.4) rotate(-45deg)',
        }}>
          <path d="M7 17L17 7M8.5 7H17V15.5" stroke="#000" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </div>
    </>
  )
}
