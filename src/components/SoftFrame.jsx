import { useEffect, useRef } from 'react'

// A project card whose edge goes soft under the pointer: it swells a little, a ripple runs round the rim from where
// the pointer came in, and the rim leans towards the pointer. Only the outline moves, so the work inside stays crisp.
const NODES = 72, RADIUS = 10, SOFT_RADIUS = 26, SWELL = 0.025, STEP = 1 / 120

// evenly spaced points on a rounded rectangle, each with the direction that points inwards
function outline(w, h, r) {
  const pts = [], line = (x0, y0, x1, y1, nx, ny) => {
    const n = Math.max(2, Math.round(Math.hypot(x1 - x0, y1 - y0) / 9))
    for (let i = 0; i < n; i++) pts.push([x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n, nx, ny])
  }
  const arc = (cx, cy, from) => { for (let i = 0; i < 8; i++) { const a = from + i / 8 * Math.PI / 2, c = Math.cos(a), s = Math.sin(a); pts.push([cx + c * r, cy + s * r, -c, -s]) } }
  line(r, 0, w - r, 0, 0, 1); arc(w - r, r, -Math.PI / 2)
  line(w, r, w, h - r, -1, 0); arc(w - r, h - r, 0)
  line(w - r, h, r, h, 0, -1); arc(r, h - r, Math.PI / 2)
  line(0, h - r, 0, r, 1, 0); arc(r, r, Math.PI)
  return pts
}

export default function SoftFrame({ active, children }) {
  const ref = useRef(null), engine = useRef(null)

  useEffect(() => {
    const el = ref.current
    if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const dip = new Float32Array(NODES), speed = new Float32Array(NODES)
    const S = { on: false, grow: 0, growV: 0, x: 0, y: 0, frame: 0, last: 0, spare: 0, t: 0, kick: false }
    // where a point of the box sits on the rim, 0 to 1 clockwise from the top left
    const rimAt = (x, y, w, h) => {
      const d = [y, w - x, h - y, x], side = d.indexOf(Math.min(...d)), P = 2 * (w + h)
      return [x, w + y, w + h + (w - x), 2 * w + h + (h - y)][side] / P
    }
    const step = (w, h) => {
      S.t += STEP
      S.growV += ((S.on ? 1 : 0) - S.grow) * 190 * STEP - S.growV * 15 * STEP; S.grow += S.growV * STEP
      const unit = Math.min(w, h) / 100, at = rimAt(S.x, S.y, w, h)
      const edge = Math.min(S.x, w - S.x, S.y, h - S.y), close = S.on ? Math.max(0, 1 - edge / (Math.min(w, h) * 0.42)) : 0
      if (S.kick) { S.kick = false; for (let i = 0; i < NODES; i++) { let d = Math.abs(i / NODES - at); d = Math.min(d, 1 - d); speed[i] += Math.exp(-((d / 0.045) ** 2)) * unit * 60 } }
      for (let i = 0; i < NODES; i++) {
        const s = i / NODES; let d = Math.abs(s - at); d = Math.min(d, 1 - d)
        const breath = 0.9 + 0.6 * Math.sin(s * Math.PI * 6 + S.t * 1.3) + 0.6 * Math.sin(s * Math.PI * 10 - S.t * 0.9)
        const goal = (S.on ? breath * unit * 1.15 : 0) - Math.exp(-((d / 0.07) ** 2)) * close * unit * 1.8
        const around = dip[(i + 1) % NODES] + dip[(i + NODES - 1) % NODES] - 2 * dip[i]
        speed[i] += ((goal - dip[i]) * 70 + around * 520 - speed[i] * 6.5) * STEP
      }
      for (let i = 0; i < NODES; i++) dip[i] += speed[i] * STEP
    }
    const paint = (w, h) => {
      const g = Math.max(0, S.grow), pts = outline(w, h, RADIUS + (SOFT_RADIUS - RADIUS) * Math.min(1.1, g)), n = pts.length
      let d = ''
      for (let k = 0; k < n; k++) {
        const [x, y, nx, ny] = pts[k]
        const f = rimAt(Math.min(w, Math.max(0, x)), Math.min(h, Math.max(0, y)), w, h) * NODES, i = Math.floor(f) % NODES, m = f - Math.floor(f)
        const a = dip[(i + NODES - 1) % NODES], b = dip[i], c = dip[(i + 1) % NODES], e = dip[(i + 2) % NODES]
        const v = Math.max(0, b + 0.5 * m * (c - a + m * (2 * a - 5 * b + 4 * c - e + m * (3 * (b - c) + e - a))))
        d += `${k ? 'L' : 'M'}${(x + nx * v).toFixed(1)} ${(y + ny * v).toFixed(1)}`
      }
      el.style.clipPath = `path("${d}Z")`
      el.style.transform = `scale(${1 + S.grow * SWELL})`
    }
    const run = (now) => {
      const w = el.offsetWidth, h = el.offsetHeight
      S.spare = Math.min(0.05, S.spare + (now - S.last) / 1000); S.last = now
      while (S.spare >= STEP) { step(w, h); S.spare -= STEP }
      const calm = !S.on && Math.abs(S.grow) < 0.002 && Math.abs(S.growV) < 0.01 && dip.every((v, i) => Math.abs(v) < 0.05 && Math.abs(speed[i]) < 0.5)
      if (calm) { dip.fill(0); speed.fill(0); S.grow = S.growV = 0; S.frame = 0; el.style.clipPath = ''; el.style.transform = ''; return }
      paint(w, h)
      S.frame = requestAnimationFrame(run)
    }
    const track = (e) => { const b = el.getBoundingClientRect(); S.x = (e.clientX - b.left) / b.width * el.offsetWidth; S.y = (e.clientY - b.top) / b.height * el.offsetHeight }
    const enter = (e) => { track(e); S.kick = true }
    el.addEventListener('pointerenter', enter); el.addEventListener('pointermove', track, { passive: true })
    engine.current = (on) => {
      if (S.on === on) return
      S.on = on
      if (!S.frame) { S.last = performance.now(); S.spare = 0; S.frame = requestAnimationFrame(run) }
    }
    return () => { cancelAnimationFrame(S.frame); el.removeEventListener('pointerenter', enter); el.removeEventListener('pointermove', track); engine.current = null; el.style.clipPath = ''; el.style.transform = '' }
  }, [])

  useEffect(() => { engine.current?.(active) }, [active])

  return <div ref={ref} style={{ position: 'absolute', inset: 0, overflow: 'hidden', borderRadius: RADIUS, background: '#0b0e18' }}>{children}</div>
}
