import { useEffect, useRef } from 'react'

// The light of the Cisco cover, drawn per pixel, and the white plate of the card it falls on. The light is full at one
// point on the card's edge and thins to a hairline on both sides; it travels while the card is working.
// One spring drives both, so the light never leaves the edge.

const VIEW = { w: 880, h: 560 }

const VERT = 'attribute vec2 a; void main(){ gl_Position = vec4(a, 0., 1.); }'
const FRAG = `
precision highp float;
uniform vec2 uRes; uniform vec2 uHalf; uniform float uR, uT, uHead, uLen, uGain, uInner, uBody, uBase; uniform vec3 uLamp[7];
const float PI = 3.14159265;
float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float box(vec2 p, vec2 b, float r){ vec2 q = abs(p) - b + r; return length(max(q, 0.)) + min(max(q.x, q.y), 0.) - r; }
// How far round the edge the nearest point lies, 0 to 1, clockwise from the top left
float along(vec2 p, vec2 b, float r){
  vec2 i = b - r; float X = 2.*i.x, Y = 2.*i.y, C = PI*r*.5, P = 2.*X + 2.*Y + 4.*C, s;
  vec2 o = abs(p) - i; vec2 d = p - clamp(p, -i, i);
  if (o.x > 0. && o.y > 0.) {
    if (p.x > 0. && p.y < 0.) s = X + r*atan(d.x, -d.y);
    else if (p.x > 0.) s = X + C + Y + r*atan(d.y, d.x);
    else if (p.y > 0.) s = X + 2.*C + Y + X + r*atan(-d.x, d.y);
    else s = 2.*X + 3.*C + 2.*Y + r*atan(-d.y, -d.x);
  } else if (o.y > o.x) s = p.y < 0. ? p.x + i.x : X + 2.*C + Y + i.x - p.x;
  else s = p.x > 0. ? X + C + p.y + i.y : 2.*X + 3.*C + Y + i.y - p.y;
  return s / P;
}
vec3 hue(float t){
  vec3 teal = vec3(.20, .60, 1.), cyan = vec3(.17, .47, 1.), blue = vec3(.15, .34, 1.), violet = vec3(.24, .30, .98);
  return t < .33 ? mix(teal, cyan, t/.33) : t < .66 ? mix(cyan, blue, (t-.33)/.33) : mix(blue, violet, (t-.66)/.34);
}
void main(){
  vec2 p = (gl_FragCoord.xy / uRes - .5) * vec2(${VIEW.w}., ${VIEW.h}.); p.y = -p.y;
  vec3 col = vec3(.016, .02, .034);

  // The opening glow, coming up from under the frame
  vec2 g = vec2(p.x / 470., (p.y - 250.) / 215.);
  float low = exp(-dot(g, g) * 1.5);
  col += hue(clamp(.52 + p.x / 640. + .1*sin(uT*.35), 0., 1.)) * low * low * uBase * .95 + vec3(.1,.2,.5) * low * uBase * .22;

  float d = box(p, uHalf, uR);
  float u = along(p, uHalf, uR);
  float k = u - uHead; k -= floor(k + .5);
  // Full at the head, a longer tail behind it than in front
  float reach = uLen * (k < 0. ? 1.25 : .8);
  float e = max(0., 1. - abs(k) / reach); e = e*e*(3.-2.*e);
  float aa = ${VIEW.w}. / uRes.x;
  float inside = smoothstep(aa, -aa, d);

  // The body: near black glass, holding back what is behind it, light welling up inside its edge
  float shade = clamp(p.y / uHalf.y * .5 + .5, 0., 1.);
  col = mix(col, mix(vec3(.062, .066, .078), vec3(.046, .049, .06), shade), inside * uBody);
  vec3 tint = hue(.47 + .45 * sin(6.28318 * k));
  // The edge: a hairline with a hot core, then a glow whose reach swells towards the head
  float out_ = max(d, 0.);
  float line = exp(-d*d / .55) * e;
  float hot = exp(-d*d / .4) * e*e*e;
  float near = exp(-out_ / (1.5 + 5.*e*e)) * e*e;
  // What it throws into the dark comes from lamps strung along the lit stretch, so it has no corners
  float wide = 0.;
  for (int i = 0; i < 7; i++) { vec2 q = p - uLamp[i].xy; wide += uLamp[i].z * exp(-length(q) / 44.); }
  vec3 air = hue(clamp(.45 + .3 * sin(6.28318 * uHead) + p.y / 700., 0., 1.));
  float beyond = 1. - inside;
  // The same lamps seen through the object: strongest at the edge, gone well before the words
  float through = 0.;
  for (int i = 0; i < 7; i++) { vec2 q = p - uLamp[i].xy; through += uLamp[i].z * exp(-dot(q, q) / 2600.); }
  col += air * through * inside * uInner;
  col += uGain * (tint * (line * 1.25 + near * .85 * beyond) + air * wide * .3 * beyond + vec3(.82,.92,1.) * hot * .85);
  // What is left of the edge where no light falls
  col += vec3(.45,.55,.8) * exp(-d*d / .6) * uBody * .13;

  col = 1. - exp(-col * 1.35);
  col += (hash(gl_FragCoord.xy + fract(uT)) - .5) / 128.;
  gl_FragColor = vec4(col, 1.);
}`

// What each state eases to. Sizes are half sizes, in design pixels
const LOOK = {
  // The card closes to a thread of light and goes out
  rest: { x: 90, y: 0.5, r: 12, len: 0.3, gain: 0, inner: 0, body: 0, base: 0.8, speed: 0.1 },
  hello: { x: 150, y: 38, r: 38, len: 0.3, gain: 0, inner: 0, body: 0, base: 0.5, speed: 0.1 },
  load: { x: 240, y: 78, r: 12, len: 0.24, gain: 1.15, inner: 0, body: 1, base: 0.22, speed: 0.5 },
  ready: { x: 240, y: 78, r: 12, len: 0.27, gain: 1, inner: 0, body: 1, base: 0.22, speed: 0 },
  run: { x: 240, y: 78, r: 12, len: 0.24, gain: 1.15, inner: 0, body: 1, base: 0.22, speed: 0.5 },
  done: { x: 240, y: 78, r: 12, len: 0.36, gain: 1.1, inner: 0, body: 1, base: 0.34, speed: 0 },
}
const SPRUNG = ['x', 'y', 'r']
// The point a given way round the edge, the inverse of along() in the shader
function pointAt(u, { x, y, r }) {
  const i = x - r, j = y - r, X = 2 * i, Y = 2 * j, C = Math.PI * r / 2
  let s = (u - Math.floor(u)) * (2 * X + 2 * Y + 4 * C)
  const bend = (cx, cy, from) => { const a = from + s / r; return [cx + r * Math.sin(a), cy - r * Math.cos(a)] }
  if (s < X) return [s - i, -y]
  if ((s -= X) < C) return bend(i, -j, 0)
  if ((s -= C) < Y) return [x, s - j]
  if ((s -= Y) < C) return bend(i, j, Math.PI / 2)
  if ((s -= C) < X) return [i - s, y]
  if ((s -= X) < C) return bend(-i, j, Math.PI)
  if ((s -= C) < Y) return [-x, j - s]
  s -= Y
  return bend(-i, -j, Math.PI * 1.5)
}

// Where the light comes to rest: the lower right corner of the card, or under its middle once done
const restAt = (state, { x, y, r }) => {
  const X = 2 * (x - r), Y = 2 * (y - r), C = Math.PI * r / 2
  return (X + C + Y + (state === 'ready' ? C / 2 : C + X / 2)) / (2 * X + 2 * Y + 4 * C)
}

function setup(gl) {
  const program = gl.createProgram()
  for (const [type, source] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]]) {
    const shader = gl.createShader(type)
    gl.shaderSource(shader, source)
    gl.compileShader(shader)
    gl.attachShader(program, shader)
  }
  gl.linkProgram(program)
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null
  gl.useProgram(program)
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
  gl.enableVertexAttribArray(0)
  gl.bindAttribLocation(program, 0, 'a')
  gl.vertexAttribPointer(gl.getAttribLocation(program, 'a'), 2, gl.FLOAT, false, 0, 0)
  const at = {}
  for (const name of ['uRes', 'uHalf', 'uR', 'uT', 'uHead', 'uLen', 'uGain', 'uInner', 'uBody', 'uBase', 'uLamp']) at[name] = gl.getUniformLocation(program, name)
  return at
}

export default function AgentLight({ face }) {
  const ref = useRef(null)
  const plate = useRef(null)
  const enter = useRef(null)

  useEffect(() => {
    const canvas = ref.current
    // Held here: a last frame can land after React has let go of the ref
    const box = plate.current.style
    const gl = canvas.getContext('webgl', { alpha: false, antialias: false })
    const at = gl && setup(gl)
    if (!at) { canvas.style.display = 'none'; return }
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const lamps = new Float32Array(21)
    const v = { ...LOOK.rest }, speed = { x: 0, y: 0, r: 0 }
    let from = 0, to = LOOK.rest, state = 'rest', since = 0, head = 0, clock = 4, frame = 0, last = 0

    const size = () => {
      const width = Math.min(1900, Math.round((canvas.getBoundingClientRect().width || VIEW.w) * Math.min(2, window.devicePixelRatio || 1)))
      if (Math.abs(canvas.width - width) < 24) return
      canvas.width = width
      canvas.height = Math.round(width * VIEW.h / VIEW.w)
      gl.viewport(0, 0, canvas.width, canvas.height)
    }
    const paint = () => {
      box.width = `${v.x * 2}px`; box.height = `${v.y * 2}px`; box.borderRadius = `${Math.min(v.r, v.y)}px`
      gl.uniform2f(at.uRes, canvas.width, canvas.height)
      gl.uniform2f(at.uHalf, v.x, v.y)
      gl.uniform1f(at.uR, Math.min(v.r, v.y, v.x))
      gl.uniform1f(at.uT, clock); gl.uniform1f(at.uHead, head); gl.uniform1f(at.uLen, v.len); gl.uniform1f(at.uGain, v.gain)
      gl.uniform1f(at.uInner, v.inner); gl.uniform1f(at.uBody, v.body)
      gl.uniform1f(at.uBase, v.base)
      for (let i = 0; i < 7; i++) {
        const off = (i - 3.4) / 3.4
        const [px, py] = pointAt(head + off * v.len * 0.5, { x: v.x, y: v.y, r: Math.min(v.r, v.y, v.x) })
        lamps.set([px, py, Math.pow(1 - Math.abs(off), 1.2) * 0.62], i * 3)
      }
      gl.uniform3fv(at.uLamp, lamps)
      gl.drawArrays(gl.TRIANGLES, 0, 3)
    }
    enter.current = next => {
      state = next; to = LOOK[next]; since = 0; from = head - Math.floor(head)
      // Nothing of the last card may linger behind the mark
      if (next === 'hello') Object.assign(v, { x: to.x, y: to.y, r: to.r, gain: 0, body: 0 })
      if (still) { Object.assign(v, to); head = restAt(next, v); size(); paint() }
    }
    const tick = now => {
      const dt = Math.min(0.04, (now - (last || now)) / 1000)
      last = now; clock += dt; since += dt
      for (const key in to) {
        if (SPRUNG.includes(key)) {
          const [k, c] = [105, 17.5]
          speed[key] += ((to[key] - v[key]) * k - speed[key] * c) * dt
          v[key] = Math.max(0.5, v[key] + speed[key] * dt)
        } else v[key] += (to[key] - v[key]) * (1 - Math.exp(-dt * (state === 'rest' && key !== 'base' ? 7 : 4.5)))
      }
      if (state === 'ready' || state === 'done') {
        // Always onward, the way it was already travelling
        let goal = restAt(state, v)
        if (goal < from + 0.1) goal += 1
        const t = Math.min(1, since / 1.5)
        head = from + (goal - from) * (1 - Math.pow(1 - t, 3))
      } else head += v.speed * dt
      paint()
      frame = requestAnimationFrame(tick)
    }
    size()
    paint()
    if (still) return
    // It only draws while it can be seen
    const io = new IntersectionObserver(([entry]) => {
      cancelAnimationFrame(frame)
      last = 0
      if (entry.isIntersecting) { size(); frame = requestAnimationFrame(tick) }
    })
    io.observe(canvas)
    window.addEventListener('resize', size)
    return () => { io.disconnect(); cancelAnimationFrame(frame); window.removeEventListener('resize', size) }
  }, [])

  useEffect(() => { enter.current?.(face) }, [face])
  return <><canvas ref={ref} className="ac-light" aria-hidden /><i ref={plate} className="ac-plate" /></>
}
