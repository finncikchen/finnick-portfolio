import { useEffect, useRef } from 'react'
import { setSound, turnedOff, useSound } from './sound'

// The sound switch and Contact me are one piece of liquid glass. Both shapes go into a single distance field with a
// soft minimum, and the one outline that comes out clips the blur, the tint and the light on the rim, so they lean
// towards each other, run together, swell and pull apart as a liquid would. Springs drive it, so it can turn back midway.
// Positions are measured from the left end of the pill: the switch rests 8px away, a circle of the same radius.
const R = 20, REST = -28, INSIDE = 28, PAD = 72
const CALM = 11, RUNNY = 36 // how far the two shapes reach for each other
const clamp = (v, a = 0, b = 1) => Math.min(Math.max(v, a), b)

const capsule = (x, y, x0, x1, cy, r) => Math.hypot(x - clamp(x, x0, x1), y - cy) - r

// S: drop centre (x, y), radius r, stretch along its path, reach k; w: width of the pill
function outline(S, w) {
  const field = (x, y) => {
    const a = capsule(x, y, R, w - R, R, R), b = capsule(x, y, S.x - S.stretch, S.x + S.stretch, S.y, S.r)
    const h = Math.max(S.k - Math.abs(a - b), 0) / S.k
    return Math.min(a, b) - (h * h * S.k) / 4
  }
  const spine = (x) => S.y + (R - S.y) * clamp((x - S.x) / Math.max(R - S.x, 1))
  const edge = (inside, outside, f) => { for (let i = 0; i < 14; i++) { const m = (inside + outside) / 2; if (f(m) < 0) inside = m; else outside = m } return inside }
  const axis = (x) => field(x, spine(x))
  let path = '', from = null
  for (let x = -PAD; x <= w + 12; x++) {
    const inside = axis(x) < 0
    if (inside && from === null) from = edge(x, x - 1, axis)
    else if (!inside && from !== null) {
      const to = edge(x - 1, x, axis), top = [], low = [], n = Math.ceil((to - from) / 2.4) + 20
      for (let i = 0; i <= n; i++) {
        const px = from + ((to - from) * (1 - Math.cos((Math.PI * i) / n))) / 2, c = spine(px)
        top.push(`${(px + PAD).toFixed(2)} ${(edge(c, c - 34, (y) => field(px, y)) + 12).toFixed(2)}`)
        low.push(`${(px + PAD).toFixed(2)} ${(edge(c, c + 34, (y) => field(px, y)) + 12).toFixed(2)}`)
      }
      path += `M${top.join('L')}L${low.reverse().join('L')}Z`
      from = null
    }
  }
  return path
}

// `until` is the section that sends it away
export default function SoundSwitch({ until }) {
  const on = useSound()
  const root = useRef(null), surface = useRef(null), flood = useRef(null)

  useEffect(() => {
    const el = root.current, glass = surface.current, pill = glass.parentElement
    const layers = glass.querySelectorAll('div'), shapes = glass.querySelectorAll('[data-shape]'), svg = glass.querySelector('svg'), ink = glass.querySelector('[data-ink]'), bars = el.firstElementChild
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const spring = (v, stiff, damp) => ({ v, to: v, speed: 0, stiff, damp })
    const M = { x: spring(REST, 150, 15), y: spring(R, 260, 14), lean: spring(0, 260, 14), r: spring(R, 220, 15), k: spring(CALM, 60, 14), ink: spring(el.getAttribute('aria-pressed') === 'true' ? 1 : 0, 70, 15) }
    let w = pill.offsetWidth, raf = 0, last = 0, gone = false, press = [0, 0]

    const draw = () => {
      const S = { x: M.x.v + M.lean.v, y: M.y.v, r: Math.max(M.r.v, 2), k: Math.max(M.k.v, 1), stretch: clamp(Math.abs(M.x.speed) * 0.022, 0, 9) }
      S.r -= S.stretch * 0.28 // it thins as it stretches
      const d = outline(S, w), away = clamp((-4 - S.x) / 16)
      shapes.forEach((n) => n.setAttribute('d', d))
      layers.forEach((n) => { n.style.clipPath = `path('${d}')` })
      // the colour spreads from where it was pressed, and thins out like dye once it is in the pill
      const i = clamp(M.ink.v, 0, 1.1)
      ink.setAttribute('cx', S.x + press[0] * (1 - clamp(i)) + PAD); ink.setAttribute('cy', S.y + press[1] * (1 - clamp(i)) + 12)
      ink.setAttribute('r', i * (S.r + S.stretch + 9)); ink.style.opacity = clamp((INSIDE - 6 - S.x) / 40)
      bars.style.transform = `translate(${S.x - REST}px, ${S.y - R}px) scale(${S.r / R})`; bars.style.opacity = away
    }
    const step = (now) => {
      const dt = Math.min((now - last) / 1000, 0.05); last = now
      // the neck holds on until the drop is most of the way out, then thins and lets go
      if (!gone && M.x.v < REST + 5) M.k.to = CALM
      if (gone && M.x.v > INSIDE - 6) M.k.to = CALM
      let busy = false
      Object.values(M).forEach((s) => {
        for (let i = 0; i < 5; i++) { s.speed += ((s.to - s.v) * s.stiff - s.speed * s.damp) * (dt / 5); s.v += s.speed * (dt / 5) }
        if (Math.abs(s.to - s.v) > 0.01 || Math.abs(s.speed) > 0.05) busy = true
        else { s.v = s.to; s.speed = 0 }
      })
      draw()
      raf = busy ? requestAnimationFrame(step) : 0
    }
    const go = () => {
      if (still) { Object.values(M).forEach((s) => { s.v = s.to; s.speed = 0 }); draw(); return }
      if (!raf) { last = performance.now(); raf = requestAnimationFrame(step) }
    }

    const place = (e) => { const b = el.getBoundingClientRect(); return [((e.clientX - b.left) / b.width) * 2 * R - R, ((e.clientY - b.top) / b.height) * 2 * R - R] }
    const move = (e) => {
      if (e.pointerType !== 'mouse' || gone) return
      const [x, y] = place(e)
      M.lean.to = x * 0.17; M.y.to = R + y * 0.17; M.r.to = R + 1.4
      go()
    }
    const rest = () => { M.lean.to = 0; M.y.to = R; M.r.to = gone ? 7 : R; go() }
    const down = () => { if (!gone) { M.r.to = R - 2.4; go() } }
    const up = (e) => { if (!gone) { M.r.to = e.pointerType === 'mouse' ? R + 1.4 : R; go() } }
    const events = { pointerenter: move, pointermove: move, pointerleave: rest, pointerdown: down, pointerup: up }
    Object.entries(events).forEach(([name, f]) => el.addEventListener(name, f))

    const fit = () => {
      w = pill.offsetWidth
      svg.setAttribute('viewBox', `0 0 ${w + PAD + 12} 64`)
      if (!raf) draw()
    }
    const ro = new ResizeObserver(fit); ro.observe(pill); fit()

    // It is inside the pill while the work is on screen, and after the visitor turns sound off.
    // Then resting on Contact me brings it out again, so sound can be turned back on.
    let working = false, peek = false, timer = 0
    const settle = (now) => {
      const next = working || (turnedOff() && !peek)
      if (next !== gone) {
        gone = next
        el.toggleAttribute('data-gone', gone); el.tabIndex = gone ? -1 : 0
        M.x.to = gone ? INSIDE : REST; M.x.damp = gone ? 19 : 13
        M.r.to = gone ? 7 : R; M.lean.to = 0; M.y.to = R; M.k.to = RUNNY; M.k.v = Math.max(M.k.v, 18)
      }
      if (now) Object.values(M).forEach((s) => { s.v = s.to; s.speed = 0 })
      go()
    }
    const show = (e) => { if (e.type === 'focusin' && !e.target.matches(':focus-visible')) return; clearTimeout(timer); peek = true; settle() }
    const hide = (e) => { clearTimeout(timer); timer = setTimeout(() => { peek = false; settle() }, e.pointerType === 'touch' ? 3000 : 700) }
    const near = { pointerenter: show, pointerleave: hide, focusin: show, focusout: hide }
    Object.entries(near).forEach(([name, f]) => pill.addEventListener(name, f))
    flood.current = (next, e) => {
      press = e.detail ? place(e) : [0, 0]; M.ink.to = next ? 1 : 0
      setSound(next)
      clearTimeout(timer); peek = next
      settle()
    }
    settle(true)

    const section = document.querySelector(until)
    let first = true
    const watch = new IntersectionObserver(([e]) => {
      working = e.isIntersecting || e.boundingClientRect.top < 0
      settle(first) // no show if the page opened further down
      first = false
    }, { rootMargin: '0px 0px -35% 0px' })
    if (section) watch.observe(section)
    return () => {
      cancelAnimationFrame(raf); clearTimeout(timer); watch.disconnect(); ro.disconnect()
      Object.entries(events).forEach(([name, f]) => el.removeEventListener(name, f))
      Object.entries(near).forEach(([name, f]) => pill.removeEventListener(name, f))
    }
  }, [until])

  return (
    <>
      <div ref={surface} className="liquid" aria-hidden="true">
        <div className="liquid-blur" /><div className="liquid-glow" />
        <svg>
          <defs>
            <linearGradient id="liquid-rim" x1="0.1" y1="0" x2="0.35" y2="1">
              <stop offset="0" stopColor="#fff" stopOpacity="0.42" /><stop offset="0.38" stopColor="#dfe4ff" stopOpacity="0.1" /><stop offset="0.7" stopColor="#dfe4ff" stopOpacity="0.07" /><stop offset="1" stopColor="#e6e9ff" stopOpacity="0.3" />
            </linearGradient>
            <linearGradient id="liquid-sheen" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="var(--sheen)" /><stop offset="0.7" stopColor="transparent" /></linearGradient>
            <radialGradient id="liquid-ink"><stop offset="0.72" stopColor="var(--flood)" /><stop offset="1" stopColor="var(--flood)" stopOpacity="0" /></radialGradient>
            <clipPath id="liquid-shape"><path data-shape /></clipPath>
          </defs>
          <path data-shape fill="var(--tint)" /><path data-shape fill="url(#liquid-sheen)" />
          <g clipPath="url(#liquid-shape)">
            <circle data-ink fill="url(#liquid-ink)" />
            {/* light gathering inside the edge, which is what gives the glass its thickness */}
            <path data-shape className="liquid-depth" fill="none" stroke="url(#liquid-rim)" strokeWidth="7" />
          </g>
          <path data-shape fill="none" stroke="url(#liquid-rim)" strokeWidth="1.1" />
        </svg>
      </div>
      <button ref={root} type="button" className="sound-switch" data-on={on} aria-label="Sound" aria-pressed={on} title={on ? 'Sound on' : 'Sound off'}
        onClick={(e) => flood.current(!on, e)}>
        <span className="sound-bars"><i /><i /><i /><i /></span>
      </button>
    </>
  )
}
