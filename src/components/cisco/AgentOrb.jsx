import { useEffect, useRef } from 'react'
import lottie from 'lottie-web/build/player/lottie_light'
import hello from './orb-hello.json'
import responding from './orb-responding.json'

// The Cisco AI Assistant's own mark, played from the prototype's original animation files.
// hello: the ring draws itself and the lens rolls in. work: it splits into two balls that keep meeting.
// end: the balls fold back into the ring.
const FPS = 60
const LOOP = [30, 90]

export default function AgentOrb({ phase }) {
  const ref = useRef(null)
  const play = useRef(null)

  useEffect(() => {
    const [a, b] = ref.current.children
    const load = (container, data) => lottie.loadAnimation({ container, renderer: 'svg', loop: false, autoplay: false, animationData: structuredClone(data) })
    const greet = load(a, hello), work = load(b, responding)
    let frame = 0, was = 'off', at = 0
    const show = (first, n) => {
      a.style.opacity = first ? 1 : 0
      b.style.opacity = first ? 0 : 1
      ;(first ? greet : work).goToAndStop(n, true)
    }
    play.current = next => {
      cancelAnimationFrame(frame)
      const from = was
      was = next
      if (next === 'off') return
      const start = performance.now()
      const tick = now => {
        const n = Math.max(0, now - start) / 1000 * FPS
        if (next === 'hello') show(true, Math.min(59.9, n))
        else if (next === 'work') {
          // Out of the ring if it was showing one, else straight into the loop
          at = n + (from === 'hello' ? 0 : LOOP[0])
          if (at > LOOP[1]) at = LOOP[0] + (at - LOOP[0]) % (LOOP[1] - LOOP[0])
          show(false, at)
        } else show(false, Math.min(119.9, LOOP[1] + n))
        if (next === 'work' || n < 60) frame = requestAnimationFrame(tick)
      }
      frame = requestAnimationFrame(tick)
    }
    return () => { cancelAnimationFrame(frame); greet.destroy(); work.destroy() }
  }, [])

  useEffect(() => { play.current?.(phase) }, [phase])
  return <span ref={ref} className="ac-orb" aria-hidden><i /><i /></span>
}
