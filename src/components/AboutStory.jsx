import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import PhotoBooth3D from './PhotoBooth3D'
import ChiliBurst from './ChiliBurst'
import mountain from '../assets/images/about/icon3d-mountain.webp'
import camera from '../assets/images/about/icon3d-camera.webp'
import hotpot from '../assets/images/about/icon3d-hotpot.webp'
import chili from '../assets/images/about/icon3d-chili.webp'

// Each is one full turn of a small 3D model, 32 frames side by side
const ICONS = { mountain, camera, hotpot, chili }
// A reel of photos that pops up beside a word and cuts quickly from one to the next.
// An icon with an entry here becomes hoverable, focusable and tappable.
const reel = (files) => Object.keys(files).sort().map((k) => files[k])
const REELS = {
  mountain: reel(import.meta.glob('../assets/images/about/hike/*.webp', { eager: true, import: 'default' })),
  camera: reel(import.meta.glob('../assets/images/about/photos/*.webp', { eager: true, import: 'default' })),
  hotpot: reel(import.meta.glob('../assets/images/about/eat/*.webp', { eager: true, import: 'default' })),
}
const CUT_MS = 340

// The words sit beside the photo booth. A keyword is { t, to } for a case study,
// or { t, icon } for words that carry a small 3D object, which turns around on hover.
const TEXT = [
  ["I'm a product designer who loves figuring out how things work, and imagining how they could be better."],
  ["I've worked with teams at ", { t: 'Cisco', to: '/work/cisco' }, ', ', { t: 'ByteDance', to: '/work/bytedance' }, ', ', { t: 'Bosch', to: '/work/bosch' }, ", and T-Mobile. Now I'm studying HCI at the University of Washington."],
  ['I enjoy playing with 3D, and using code to build things I wish existed.'],
  ['Outside of work, I ', { t: 'hike', icon: 'mountain' }, ' around the Pacific Northwest and take ', { t: 'photos', icon: 'camera' }, " of everything. I'm also a huge ", { t: 'foodie', icon: 'hotpot' }, '.'],
  ['I grew up in Chengdu, so I like my interfaces clean and my food ', { t: 'aggressively spicy', icon: 'chili' }, '.'],
]
const REACH = 62
const POP = { w: 276, h: 184 }

const words = (text) => text.split(/(\s+)/).filter(Boolean).map((w, i) => (/^\s+$/.test(w) ? ' ' : <span key={i} className={w.startsWith('T-') ? 'ab-w ab-whole' : 'ab-w'}>{w}</span>))

export default function AboutStory({ photos }) {
  const root = useRef(null)
  const [open, setOpen] = useState(null) // which word's reel is out
  const [shot, setShot] = useState(0)
  const [spot, setSpot] = useState(null) // where it is, kept after closing so it can shrink away in place

  // words light up as the pointer passes and settle back a moment later
  useEffect(() => {
    if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return
    const all = [...root.current.querySelectorAll('.ab-w')], lit = new Map()
    const move = (e) => {
      const now = performance.now()
      all.forEach((w) => {
        const r = w.getBoundingClientRect()
        const dx = Math.max(r.left - e.clientX, 0, e.clientX - r.right), dy = Math.max(r.top - e.clientY, 0, e.clientY - r.bottom)
        if (Math.hypot(dx, dy * 1.3) < REACH) { w.classList.add('is-lit'); lit.set(w, now) }
      })
    }
    const settle = setInterval(() => { const now = performance.now(); lit.forEach((at, w) => { if (now - at > 1100) { w.classList.remove('is-lit'); lit.delete(w) } }) }, 150)
    window.addEventListener('pointermove', move, { passive: true })
    return () => { clearInterval(settle); window.removeEventListener('pointermove', move) }
  }, [])

  // the photo opens just under its word, or above when there is no room, and closes on scroll or a tap elsewhere
  const show = (id, el) => {
    const b = el.getBoundingClientRect(), above = b.bottom + POP.h + 20 > window.innerHeight
    setOpen(id)
    if (open !== id) setShot((n) => (n + 1) % REELS[id].length) // each visit starts on a new picture
    setSpot({ above, x: Math.min(Math.max(b.left - 10, 12), window.innerWidth - POP.w - 12), y: above ? b.top - POP.h - 10 : b.bottom + 10 })
  }
  useEffect(() => {
    if (!open) return
    const close = () => setOpen(null), tap = (e) => { if (!e.target.closest?.('.ab-thing[role]')) close() }
    window.addEventListener('scroll', close, { passive: true }); window.addEventListener('pointerdown', tap)
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const cut = still ? 0 : setInterval(() => setShot((n) => (n + 1) % REELS[open].length), CUT_MS)
    return () => { clearInterval(cut); window.removeEventListener('scroll', close); window.removeEventListener('pointerdown', tap) }
  }, [open])

  let icons = 0
  const piece = (part, i) => {
    if (typeof part === 'string') return <span key={i}>{words(part)}</span>
    if (part.icon) {
      const all = part.t.split(' '), last = all.pop()
      const turn = icons++
      return (
        <span key={i} className={`ab-thing ab-thing--${part.icon}`} {...(REELS[part.icon] && {
          role: 'button', tabIndex: 0, 'aria-label': `${part.t}, show photos`, 'aria-expanded': open === part.icon,
          onPointerEnter: (e) => { if (e.pointerType === 'mouse') show(part.icon, e.currentTarget) },
          onPointerLeave: (e) => { if (e.pointerType === 'mouse') setOpen(null) },
          onPointerUp: (e) => { if (e.pointerType !== 'mouse') { if (open === part.icon) setOpen(null); else show(part.icon, e.currentTarget) } },
          onKeyDown: (e) => { if (e.key === 'Escape') setOpen(null); else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); if (open) setOpen(null); else show(part.icon, e.currentTarget) } },
          onBlur: () => setOpen(null),
        })}>
          {all.length > 0 && <>{words(all.join(' '))}{' '}</>}
          <span className="ab-whole">{words(last)}<span className="ab-icon" aria-hidden="true" style={{ '--n': turn }}>{part.icon === 'chili' ? <ChiliBurst src={ICONS.chili} /> : <i style={{ backgroundImage: `url(${ICONS[part.icon]})` }} />}</span></span>
        </span>
      )
    }
    return <Link key={i} to={part.to} className="ab-key">{part.t}</Link>
  }

  return (
    <div ref={root} className="ab-story">
      <style>{`
        .ab-story { display: flex; flex-direction: column; align-items: center; gap: 72px; max-width: 1180px; margin: 0 auto; padding: clamp(32px, 5vw, 64px) clamp(20px, 5vw, 48px) 0; overflow-x: clip; font-size: clamp(20px, min(1.62vw, 2.5vh), 26px); line-height: 1.26; letter-spacing: -0.015em; color: #edf0f7 }
        .ab-text p { margin: 0; text-wrap: pretty }
        .ab-text p + p { margin-top: 1em }
        .ab-hi { margin: 0 0 1.2em; font: inherit; letter-spacing: inherit; color: #fff }
        .ab-booth { flex: 0 0 auto }
        .ab-stage { width: min(calc(100vw - 40px), 520px); aspect-ratio: 6 / 7 }
        .ab-press { position: absolute; left: 0; top: 0; width: 44px; height: 44px; padding: 0; border: 0; border-radius: 50%; background: transparent; cursor: pointer }
        .ab-press:focus-visible { outline: 2px solid #fff; outline-offset: 2px }
        .ab-whole { white-space: nowrap }
        .ab-w { opacity: 0.86; transition: opacity 0.6s ease }
        .ab-key { display: inline; font: inherit; letter-spacing: inherit; color: #fff; background: none; border: 0; padding: 0; cursor: pointer; text-decoration: underline; text-decoration-thickness: 1px; text-underline-offset: 0.18em; text-decoration-color: rgba(237,240,247,0.35); transition: text-decoration-color 0.2s }
        .ab-key:hover, .ab-key:focus-visible { text-decoration-color: #fff }
        .ab-key:focus-visible { outline: 2px solid #aab4ff; outline-offset: 4px; border-radius: 4px }
        .ab-icon { display: inline-block; width: 1.46em; height: 1.46em; margin: -0.42em 0 -0.42em 0.14em; vertical-align: 0.08em; animation: ab-pop 0.6s cubic-bezier(0.34, 1.5, 0.64, 1) calc(0.5s + var(--n) * 0.14s) backwards; transition: scale 0.35s cubic-bezier(0.34, 1.5, 0.64, 1) }
        .ab-icon i { display: block; width: 100%; height: 100%; background-size: 3200% 100% }
        .ab-thing:not(.ab-thing--chili):hover .ab-icon { scale: 1.35 }
        .ab-thing:not(.ab-thing--chili):hover .ab-icon i { animation: ab-turn 1.1s steps(32) }
        .ab-thing--chili { cursor: pointer; -webkit-tap-highlight-color: transparent }
        .ab-thing--chili .ab-icon { position: relative; z-index: 2 }
        .ab-sky { display: none; position: fixed; max-width: none; translate: -50% -50%; pointer-events: none }
        .ab-thing:hover .ab-w { opacity: 1; transition-duration: 0.12s }
        .ab-thing--chili .ab-w { display: inline-block; transition: opacity 0.6s ease, color 0.9s ease }
        .ab-thing--chili[data-hot] .ab-w { color: #ff9a78; opacity: 1 }
        .ab-thing[role] { cursor: pointer; text-decoration: underline; text-decoration-thickness: 1px; text-underline-offset: 0.18em; text-decoration-color: rgba(237,240,247,0.35); -webkit-tap-highlight-color: transparent }
        .ab-thing[role]:focus-visible { outline: 2px solid #aab4ff; outline-offset: 4px; border-radius: 4px }
        .ab-pop { position: fixed; left: 0; top: 0; width: ${POP.w}px; height: ${POP.h}px; z-index: 60; pointer-events: none }
        .ab-pop img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover }
        .ab-reel { position: relative; width: 100%; height: 100%; overflow: hidden; border-radius: 18px; box-shadow: 0 16px 40px rgba(0,0,10,0.5); opacity: 0; transform: scale(0.55) rotate(-5deg); transform-origin: 14% 0; transition: opacity 0.16s ease, transform 0.2s ease-in }
        .ab-pop[data-above="true"] .ab-reel { transform-origin: 14% 100% }
        .ab-pop[data-open="true"] .ab-reel { opacity: 1; transform: none; transition: opacity 0.14s ease, transform 0.5s cubic-bezier(0.34, 1.45, 0.64, 1) }
        @keyframes ab-turn { to { background-position-x: calc(100% * 32 / 31) } }
        @keyframes ab-pop { from { opacity: 0; transform: translateY(0.4em) scale(0.3) rotate(-18deg) } }
        @media (hover: hover) and (pointer: fine) { .ab-w { opacity: 0.56 } .ab-w.is-lit { opacity: 1; transition-duration: 0.12s } }
        @media (min-width: 700px) {
          /* the booth stands centred in the window, and the greeting starts on the same line as its sign */
          .ab-stage { width: min(42vw, 74vh, 560px) }
          .ab-story { --H: calc(min(42vw, 74vh, 560px) * 7 / 6); --T: max(96px, calc(50vh - var(--H) / 2 + 28px)); flex-direction: row; align-items: flex-start; gap: clamp(36px, 7vw, 110px); max-width: 1320px; padding-top: calc(var(--T) - 84px); overflow-x: visible }
          .ab-text { flex: 1 1 0; min-width: 0; max-width: 540px; padding-top: calc(var(--H) * 0.101) }
          .ab-hi { margin-top: -0.28em }
        }
        @media (min-width: 700px) and (max-width: 959px) { .ab-story { font-size: clamp(16px, 2.05vw, 19px) } }
        @media (prefers-reduced-motion: reduce) { .ab-reel, .ab-pop[data-open="true"] .ab-reel { transition: none } .ab-w { transition: none } .ab-icon, .ab-thing:not(.ab-thing--chili):hover .ab-icon i { animation: none } }
      `}</style>
      <div className="ab-booth"><PhotoBooth3D photos={photos} /></div>
      <section className="ab-text">
        <h1 className="ab-hi">Hey there! I'm Finnick.</h1>
        {TEXT.map((parts, n) => <p key={n}>{parts.map(piece)}</p>)}
      </section>
      {Object.entries(REELS).map(([id, shots]) => (
        <div key={id} className="ab-pop" aria-hidden="true" data-open={open === id} data-above={!!spot?.above} style={spot && { transform: `translate(${spot.x}px, ${spot.y}px)` }}>
          <div className="ab-reel">{shots.map((src, n) => <img key={src} src={src} alt="" decoding="async" style={{ visibility: n === shot % shots.length ? 'inherit' : 'hidden' }} />)}</div>
        </div>
      ))}
    </div>
  )
}
