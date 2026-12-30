import { useEffect, useRef } from 'react'
import { answer } from './sound'

const FRAMES = 32, CELL = 128 // the sprite is one full turn, 32 frames of 128px
const BOX = 300 // canvas size around the chili, in px
const FUSE = 1 // seconds of hovering until it blows
const QUICK = 0.4 // the same after a click or tap
const FLAKES = ['#e2482f', '#c93622', '#f0703f', '#a82a1c']
const rand = (a, b) => a + Math.random() * (b - a)

// The chili spins faster and swells while the pointer stays on its words, then bursts and grows back.
// Only a brush past lets it cool down; once it is really spinning it goes off anyway. A click or tap sets it off quickly.
export default function ChiliBurst({ src }) {
  const body = useRef(null), sky = useRef(null)

  useEffect(() => {
    const el = body.current, canvas = sky.current, host = el.closest('.ab-thing')
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const ctx = canvas.getContext('2d'), sprite = new Image()
    sprite.src = src
    let raf = 0, last = 0, hover = false, lit = false, heat = 0, turn = 0, bits = null, since = 0

    const pose = (scale, x = 0, y = 0, tilt = 0) => {
      const frame = Math.floor(turn * FRAMES) % FRAMES
      el.style.backgroundPositionX = `${(frame / (FRAMES - 1)) * 100}%`
      el.style.transform = `translate(${x}px, ${y}px) rotate(${tilt}deg) scale(${scale})`
    }
    const burst = () => {
      answer('burst')
      const size = el.offsetWidth, frame = Math.floor(turn * FRAMES) % FRAMES, n = 4, cut = CELL / n, w = (size * 1.95) / n
      bits = []
      // pieces of the chili itself, thrown out from where they were
      for (let i = 0; i < n * n; i++) {
        const cx = (i % n) - (n - 1) / 2, cy = Math.floor(i / n) - (n - 1) / 2, a = Math.atan2(cy, cx) + rand(-0.4, 0.4), v = rand(110, 250)
        bits.push({ kind: 'piece', sx: frame * CELL + (i % n) * cut, sy: Math.floor(i / n) * cut, cut, w, x: cx * w, y: cy * w, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 90, r: 0, vr: rand(-9, 9), life: rand(0.75, 1.05) })
      }
      for (let i = 0; i < 34; i++) {
        const a = rand(0, Math.PI * 2), v = rand(90, 340), seed = i % 3 === 0
        bits.push({ kind: seed ? 'seed' : 'flake', c: seed ? '#f6dfa4' : FLAKES[i % FLAKES.length], w: seed ? rand(2.8, 4.2) : rand(4, 9), x: 0, y: 0, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 110, r: rand(0, 6), vr: rand(-12, 12), life: rand(0.7, 1.15) })
      }
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      canvas.width = canvas.height = BOX * dpr
      ctx.setTransform(dpr, 0, 0, dpr, (BOX / 2) * dpr, (BOX / 2) * dpr)
      // the words beside it take the hit
      const from = host.querySelector('.ab-icon').getBoundingClientRect()
      canvas.style.left = `${from.left + from.width / 2}px`; canvas.style.top = `${from.top + from.height / 2}px`; canvas.style.display = 'block'
      host.querySelectorAll('.ab-w').forEach((word) => {
        const b = word.getBoundingClientRect(), dx = b.left + b.width / 2 - from.left - from.width / 2, dy = b.top - from.top, d = Math.hypot(dx, dy) || 1, push = Math.max(5, 16 - d * 0.05)
        word.animate([{ transform: 'none' }, { transform: `translate(${(dx / d) * push}px, ${(dy / d) * push}px) rotate(${rand(-5, 5)}deg)`, offset: 0.16 }, { transform: `translate(${(-dx / d) * 2.5}px, 0)`, offset: 0.55 }, { transform: 'none' }], { duration: 620, easing: 'ease-out' })
      })
      since = 0; heat = 0; lit = false; turn = 0
    }
    const draw = (dt) => {
      ctx.clearRect(-BOX / 2, -BOX / 2, BOX, BOX)
      bits.forEach((b) => {
        const left = 1 - since / b.life
        if (left <= 0) return
        b.vx *= 1 - 1.6 * dt; b.vy += 620 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.r += b.vr * dt
        ctx.save()
        ctx.globalAlpha = Math.min(1, left * 2.4)
        ctx.translate(b.x, b.y); ctx.rotate(b.r)
        if (b.kind === 'piece') ctx.drawImage(sprite, b.sx, b.sy, b.cut, b.cut, -b.w / 2, -b.w / 2, b.w, b.w)
        else { ctx.fillStyle = b.c; ctx.beginPath(); ctx.ellipse(0, 0, b.w / 2, b.w * (b.kind === 'seed' ? 0.34 : 0.24), 0, 0, Math.PI * 2); ctx.fill() }
        ctx.restore()
      })
    }
    const tick = (now) => {
      const dt = Math.min(Math.max(now - last, 0) / 1000, 0.1); last = now
      if (bits) {
        since += dt; draw(dt)
        // a new one pops up once the pieces are on their way down
        const g = Math.min(Math.max((since - 0.75) / 0.5, 0), 1), back = 1 + 2.4 * (g - 1) ** 3 + 1.4 * (g - 1) ** 2
        pose(g ? Math.max(back, 0) : 0)
        if (since > 1.3) { bits = null; hover = false; canvas.style.display = 'none'; host.removeAttribute('data-hot'); pose(1); raf = 0; return }
      } else {
        const on = hover || lit || heat > 0.3
        heat = Math.min(Math.max(heat + (on ? dt / (lit ? QUICK : FUSE) : -dt / 0.6), 0), 1)
        const before = turn
        turn += (0.7 + 6 * heat * heat) * dt
        if (!on && heat === 0 && Math.floor(turn) > Math.floor(before)) { turn = 0; pose(1); raf = 0; return } // comes to rest facing front
        const shake = Math.max(heat - 0.45, 0) * 5
        pose(1 + 0.95 * heat * heat, rand(-shake, shake), rand(-shake, shake), rand(-shake, shake) * 3)
        if (heat === 1) burst()
      }
      raf = requestAnimationFrame(tick)
    }
    const start = () => { host.dataset.hot = ''; if (!raf) { last = performance.now(); raf = requestAnimationFrame(tick) } }
    const enter = (e) => { if (e.pointerType === 'mouse' && !bits) { hover = true; start() } }
    const leave = (e) => { if (e.pointerType === 'mouse' && !bits) { hover = false; if (heat <= 0.3 && !lit) host.removeAttribute('data-hot') } }
    const tap = () => { if (!bits) { lit = true; start() } }
    host.addEventListener('pointerenter', enter); host.addEventListener('pointerleave', leave); host.addEventListener('pointerup', tap)
    return () => { cancelAnimationFrame(raf); host.removeEventListener('pointerenter', enter); host.removeEventListener('pointerleave', leave); host.removeEventListener('pointerup', tap) }
  }, [src])

  return <><i ref={body} style={{ backgroundImage: `url(${src})` }} /><canvas ref={sky} className="ab-sky" style={{ width: BOX, height: BOX }} /></>
}
