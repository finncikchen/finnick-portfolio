import { useSyncExternalStore } from 'react'

// Sounds for the home page (the rainy room and the project covers) and the things to press on About. Everything is made in code, so there is nothing to download. 
// The switch is on the home page, off until the visitor turns it on, and remembered after that. About has no switch:
// it only answers what the visitor sets off, so it sounds unless they have turned sound off.
const KEY = 'sound'
const read = () => { try { return localStorage.getItem(KEY) } catch { return null } }
let muted = read() === 'off', on = read() === 'on', ctx = null, out = null, rainGain = null, rainLevel = 0
const watchers = new Set()

const rand = (a, b) => a + Math.random() * (b - a)
const hush = new WeakMap()
function noise(c) {
  if (hush.has(c)) return hush.get(c)
  const b = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), d = b.getChannelData(0)
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1
  hush.set(c, b)
  return b
}

// One short sound, quick in and fading out: `tone` glides from one pitch to another, `air` is filtered noise
const shape = (c, to, t, peak, len, attack = 0.002) => {
  const g = c.createGain()
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + attack); g.gain.exponentialRampToValueAtTime(0.0001, t + len)
  g.connect(to)
  return g
}
const tone = (c, to, t, { from, end = from, peak, len, attack }) => {
  const o = c.createOscillator()
  o.frequency.setValueAtTime(from, t); o.frequency.exponentialRampToValueAtTime(end, t + len)
  o.connect(shape(c, to, t, peak, len, attack)); o.start(t); o.stop(t + len + 0.02)
}
const air = (c, to, t, { hz, q = 1, peak, len, attack, sweep }) => {
  const s = c.createBufferSource(), f = c.createBiquadFilter()
  s.buffer = noise(c); s.loop = true
  f.type = 'bandpass'; f.Q.value = q; f.frequency.setValueAtTime(hz, t)
  if (sweep) f.frequency.exponentialRampToValueAtTime(sweep, t + len)
  s.connect(f).connect(shape(c, to, t, peak, len, attack)); s.start(t, rand(0, 1.5)); s.stop(t + len + 0.02)
}

// Something small and hard being knocked: a grain of noise ringing through the object's own pitches.
// `modes` is [pitch, how long it rings (Q), loudness]
const knock = (c, to, t, modes, peak) => {
  const s = c.createBufferSource(), hit = c.createGain()
  s.buffer = noise(c)
  hit.gain.setValueAtTime(peak, t); hit.gain.exponentialRampToValueAtTime(0.0001, t + 0.006)
  s.connect(hit)
  modes.forEach(([hz, q, loud]) => {
    const f = c.createBiquadFilter(), g = c.createGain()
    f.type = 'bandpass'; f.frequency.value = hz * rand(0.98, 1.02); f.Q.value = q; g.gain.value = loud
    hit.connect(f).connect(g).connect(to)
  })
  s.start(t, rand(0, 1.5), 0.01)
}

const KEYS = [349.2, 392, 440, 523.3, 587.3, 698.5, 784] // F pentatonic, rising down the page

export const VOICES = {
  // a pull switch in a metal shade: a dull catch, then the softer release
  lamp: (c, to, t) => {
    knock(c, to, t, [[310, 3, 1.6], [1150, 5, 0.9], [2300, 6, 0.35]], 2.6)
    knock(c, to, t + rand(0.07, 0.085), [[240, 3, 1.7], [820, 5, 0.8], [1700, 6, 0.25]], 2)
  },
  // a project under the pointer: one soft wooden key, each project its own note
  key: (c, to, t, i = 0) => {
    [[1, 0.13, 0.32], [3.93, 0.022, 0.07]].forEach(([times, loud, ring]) => {
      const o = c.createOscillator(), g = c.createGain()
      o.frequency.value = KEYS[i % KEYS.length] * times
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(loud, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t + ring)
      o.connect(g).connect(to); o.start(t); o.stop(t + ring + 0.02)
    })
  },
  // one stroke on the laptop, low and padded; now and then the space bar
  type: (c, to, t, loud = 1) => {
    const space = Math.random() < 0.16, k = space ? 0.72 : rand(0.9, 1.15)
    knock(c, to, t, [[230 * k, 2, 1.3], [980 * k, 2.5, 0.55], [2500 * k, 3, 0.28]], loud * rand(0.6, 1) * (space ? 1.25 : 1))
  },
  // the photo booth: its button, the countdown, the shutter with the flash, and the curtain
  press: (c, to, t) => { tone(c, to, t, { from: 240, end: 95, peak: 0.36, len: 0.11 }); air(c, to, t, { hz: 1500, q: 1.4, peak: 0.2, len: 0.03 }) },
  count: (c, to, t) => { tone(c, to, t, { from: 880, peak: 0.13, len: 0.16, attack: 0.006 }); tone(c, to, t, { from: 1760, peak: 0.03, len: 0.1, attack: 0.006 }) },
  shutter: (c, to, t) => {
    air(c, to, t, { hz: 3000, q: 0.9, peak: 0.5, len: 0.035 }); tone(c, to, t, { from: 300, end: 120, peak: 0.24, len: 0.05 })
    air(c, to, t + 0.075, { hz: 1900, q: 0.9, peak: 0.42, len: 0.06 }); tone(c, to, t + 0.075, { from: 200, end: 90, peak: 0.24, len: 0.07 })
    air(c, to, t + 0.02, { hz: 900, sweep: 300, q: 0.6, peak: 0.1, len: 0.5, attack: 0.03 })
  },
  curtain: (c, to, t) => air(c, to, t, { hz: 900, sweep: 2100, q: 0.7, peak: 0.1, len: 0.7, attack: 0.22 }),
  // the strip sliding out of its slot: paper on metal, loudest while it moves fastest, then a small tap as it stops
  print: (c, to, t, len = 2.4) => {
    [[1300, 0.6, 0.11], [3400, 0.7, 0.05]].forEach(([hz, q, loud]) => {
      const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain()
      s.buffer = noise(c); s.loop = true
      f.type = 'bandpass'; f.Q.value = q; f.frequency.setValueAtTime(hz * 0.7, t); f.frequency.linearRampToValueAtTime(hz * 1.15, t + len * 0.5); f.frequency.linearRampToValueAtTime(hz * 0.65, t + len)
      // the same ease as the strip on screen
      const curve = Float32Array.from({ length: 48 }, (_, i) => { const x = i / 47, v = x < 0.5 ? x * 2 : (1 - x) * 2; return loud * v ** 1.6 * rand(0.8, 1) })
      curve[0] = curve[47] = 0
      g.gain.setValueCurveAtTime(curve, t, len)
      s.connect(f).connect(g).connect(to); s.start(t, rand(0, 1)); s.stop(t + len + 0.02)
    })
    knock(c, to, t + len * 0.93, [[260, 2.5, 1.2], [900, 3, 0.4]], 0.9)
  },
  // the chili goes off: a round pop, bits landing, and a new one popping up
  burst: (c, to, t) => {
    tone(c, to, t, { from: 340, end: 62, peak: 0.34, len: 0.24 }); air(c, to, t, { hz: 1500, sweep: 420, q: 0.6, peak: 0.24, len: 0.16 })
    for (let i = 0; i < 9; i++) air(c, to, t + 0.1 + Math.random() ** 1.6 * 0.65, { hz: rand(2200, 5200), q: 5, peak: rand(0.05, 0.15), len: rand(0.015, 0.035) })
    tone(c, to, t + 1.02, { from: 330, end: 700, peak: 0.12, len: 0.1 })
  },
  // the mug set down on wood
  cup: (c, to, t) => knock(c, to, t, [[170, 4, 2.6], [420, 5, 1.2], [1480, 22, 0.8], [2310, 26, 0.35]], 2.6),
}

// Rain outside a closed window. The body is thousands of separate drops, not a steady hiss, with a low
// far-off wash under them and a few heavier ones tapping the glass. Loops without a seam.
export function rainBuffer(c, len = 14) {
  const rate = c.sampleRate, n = len * rate, b = c.createBuffer(2, n, rate), sides = [b.getChannelData(0), b.getChannelData(1)]
  const lap = rate
  sides.forEach((d) => {
    const raw = new Float32Array(n + lap)
    let a = 0, e = 0, low = 0
    for (let i = 0; i < raw.length; i++) { a += (Math.random() * 2 - 1 - a) * 0.07; e += (a - e) * 0.07; low += (e - low) * 0.012; raw[i] = (e - low) * 0.55 }
    for (let i = 0; i < n; i++) { const k = Math.min(i / lap, 1); d[i] = raw[i] * Math.sqrt(k) + (k < 1 ? raw[n + i] * Math.sqrt(1 - k) : 0) }
  })
  const drop = (loud, dull, fade) => {
    const at = Math.floor(rand(0, n)), pan = Math.random(), l = loud * Math.sqrt(1 - pan), r = loud * Math.sqrt(pan)
    let v = 0, w = 0
    for (let i = 0; i < fade * 5; i++) {
      v += ((Math.random() * 2 - 1) * Math.exp(-i / fade) - v) * dull; w += (v - w) * dull
      const k = (at + i) % n
      sides[0][k] += w * l; sides[1][k] += w * r
    }
  }
  for (let j = 0; j < len * 420; j++) drop(0.02 + 0.16 * Math.random() ** 5, rand(0.12, 0.34), rand(0.0015, 0.005) * rate)
  // the taps: a short dull ring of the pane
  for (let j = 0; j < len * 5; j++) {
    const at = Math.floor(rand(0, n)), hz = rand(320, 780), loud = 0.012 + 0.03 * Math.random() ** 2, fade = rand(0.004, 0.009) * rate, pan = rand(0.2, 0.8)
    for (let i = 0; i < fade * 6; i++) {
      const v = Math.sin((i / rate) * hz * 6.283) * Math.min(i / 40, 1) * Math.exp(-i / fade) * loud, k = (at + i) % n
      sides[0][k] += v * (1 - pan); sides[1][k] += v * pan
    }
  }
  // it comes and goes a little; whole cycles, so the loop still meets itself
  sides.forEach((d) => { for (let i = 0; i < n; i++) { const x = (i / n) * 6.283; d[i] *= 1 + 0.12 * Math.sin(x * 2) + 0.07 * Math.sin(x * 5 + 1) } })
  return b
}

function wake() {
  if (muted) return
  if (!ctx) {
    const Ctx = window.AudioContext || window.webkitAudioContext
    if (!Ctx) return
    ctx = new Ctx()
    const guard = ctx.createDynamicsCompressor()
    out = ctx.createGain(); out.gain.value = 0.42
    out.connect(guard).connect(ctx.destination)
  }
  if (ctx.state !== 'running' && !document.hidden) ctx.resume().then(applyRain, () => {})
  applyRain()
}
function applyRain() {
  if (!ctx || (!rainGain && !(on && rainLevel))) return
  if (!rainGain) {
    const s = ctx.createBufferSource()
    rainGain = ctx.createGain(); rainGain.gain.value = 0
    s.buffer = rainBuffer(ctx); s.loop = true; s.connect(rainGain).connect(out); s.start()
  }
  rainGain.gain.setTargetAtTime(on ? rainLevel : 0, ctx.currentTime, 0.35)
}

export const play = (name, ...rest) => { if (on && ctx && !document.hidden) VOICES[name](ctx, out, ctx.currentTime + 0.005, ...rest) }
// the same for something the visitor set off on About; browsers stay silent until the page has had a click or key
export const answer = (name, ...rest) => {
  if (muted || document.hidden || navigator.userActivation?.hasBeenActive === false) return
  wake()
  if (ctx) VOICES[name](ctx, out, ctx.currentTime + 0.005, ...rest)
}
// 0 to 1: how much of the rainy window is in view
export const setRain = (level) => { if (Math.abs(level - rainLevel) < 0.01 && level !== 0) return; if (level === rainLevel) return; rainLevel = level; applyRain() }

export function setSound(next) {
  on = next; muted = !next
  try { localStorage.setItem(KEY, on ? 'on' : 'off') } catch { /* private mode: it just isn't remembered */ }
  watchers.forEach((f) => f())
  if (on) wake()
  else if (ctx) { applyRain(); setTimeout(() => { if (!on) ctx.suspend() }, 900) }
}
export const turnedOff = () => muted // chosen by the visitor, not just the quiet start
export const useSound = () => useSyncExternalStore((f) => { watchers.add(f); return () => watchers.delete(f) }, () => on)

// browsers allow sound only after a click or key, so a remembered "on" waits for the first one
if (typeof window !== 'undefined') {
  ['pointerup', 'keydown'].forEach((e) => window.addEventListener(e, () => { if (on && ctx?.state !== 'running') wake() }, { capture: true }))
  document.addEventListener('visibilitychange', () => { if (!ctx) return; if (document.hidden) ctx.suspend(); else wake() })
}
