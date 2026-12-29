import { useRef } from 'react'
import gsap from 'gsap'
import { useGSAP } from '@gsap/react'
import { SplitText } from 'gsap/SplitText'
import Header from '../components/Header'
import SiteFooter from '../components/SiteFooter'
import SpotlightCursor from '../components/SpotlightCursor'
import AboutStory from '../components/AboutStory'
import { F } from '../components/caseTokens'
import homeBg from '../assets/images/home-bg.webp'
import booth1 from '../assets/images/about/booth1.webp'
import booth2 from '../assets/images/about/booth2.webp'
import booth3 from '../assets/images/about/booth3.webp'

gsap.registerPlugin(useGSAP, SplitText)

const INK = '#f2f4f8'

const PHOTOS = [booth1, booth2, booth3]

export default function About() {
  const pageRef = useRef(null)

  // the greeting behaves like the home page headline: it assembles letter by letter,
  // the letters lean toward the cursor, and hovering a word sends a ripple through it
  useGSAP((_, contextSafe) => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const title = pageRef.current.querySelector('.ab-hi')
    let chars = []
    SplitText.create(title, {
      type: 'words, chars', charsClass: 'ab-hi-char', wordsClass: 'ab-hi-word', autoSplit: true,
      onSplit: (self) => {
        chars = self.chars.map(el => ({
          el,
          y: gsap.quickTo(el, 'y', { duration: 0.5, ease: 'power3.out' }),
          r: gsap.quickTo(el, 'rotation', { duration: 0.5, ease: 'power3.out' }),
        }))
        return gsap.from(self.chars, { autoAlpha: 0, yPercent: 60, duration: 0.7, ease: 'power3.out', stagger: 0.02, delay: 0.15 })
      },
    })
    if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return

    const REACH = 130
    let resting = true
    const onMove = contextSafe((e) => {
      const box = title.getBoundingClientRect()
      const near = e.clientY > box.top - REACH && e.clientY < box.bottom + REACH
      if (!near) {
        if (!resting) { chars.forEach(c => { c.y(0); c.r(0) }); resting = true }
        return
      }
      resting = false
      chars.forEach(({ el, y, r }) => {
        const b = el.getBoundingClientRect()
        const dx = e.clientX - b.left - b.width / 2
        const dy = e.clientY - b.top - b.height / 2 + gsap.getProperty(el, 'y')
        const pull = Math.max(0, 1 - Math.hypot(dx, dy) / REACH)
        y(-12 * pull * pull)
        r(gsap.utils.clamp(-7, 7, dx / 14) * pull)
      })
    })
    const onOver = contextSafe((e) => {
      const word = e.target.closest('.ab-hi-word')
      if (!word || word.contains(e.relatedTarget)) return
      gsap.fromTo(word.querySelectorAll('.ab-hi-char'), { yPercent: 0 }, { yPercent: -16, duration: 0.22, ease: 'power2.out', yoyo: true, repeat: 1, stagger: 0.022, overwrite: 'auto' })
    })
    window.addEventListener('mousemove', onMove, { passive: true })
    title.addEventListener('mouseover', onOver)
    return () => { window.removeEventListener('mousemove', onMove); title.removeEventListener('mouseover', onOver) }
  }, { scope: pageRef })

  return (
    <div ref={pageRef} style={{ position: 'relative', background: '#07090f', color: INK, fontFamily: F, minHeight: '100vh' }}>
      {/* same curtain backdrop and darkness as the home page */}
      <div style={{ position: 'fixed', inset: 0, pointerEvents: 'none', backgroundImage: `url(${homeBg})`, backgroundSize: 'cover', backgroundPosition: 'center', opacity: 0.55, filter: 'brightness(1.3)' }} />
      <div style={{ position: 'fixed', inset: 0, pointerEvents: 'none', background: 'rgba(2,4,12,0.82)' }} />
      <div style={{ position: 'relative' }}>
      <SpotlightCursor />
      <Header />

      <AboutStory photos={PHOTOS} />

      <SiteFooter />
      </div>
    </div>
  )
}
