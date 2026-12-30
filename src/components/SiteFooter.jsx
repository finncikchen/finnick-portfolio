import { useRef } from 'react'
import gsap from 'gsap'
import { useGSAP } from '@gsap/react'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { SplitText } from 'gsap/SplitText'

gsap.registerPlugin(useGSAP, ScrollTrigger, SplitText)

const FONT = '"Manrope", "Inter", sans-serif'

const LINKS = [
  ['Contact', 'mailto:c4han@uw.edu'],
  ['LinkedIn', 'https://www.linkedin.com/in/finnick-chen'],
  ['Resume', '/Finnick_Chen_Resume.pdf'],
]

const CSS = `
.site-foot{box-sizing:content-box;max-width:1120px;margin:0 auto;padding:clamp(96px,14vh,160px) clamp(20px,8vw,160px) clamp(28px,4vh,44px);display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:4px 24px;font-family:${FONT};font-size:14px;color:rgba(255,255,255,0.6)}
.site-foot nav{display:flex;align-items:center}
.site-foot a{color:inherit;text-decoration:none;padding:12px 0;transition:color 0.2s ease}
.site-foot a+a::before{content:'·';margin:0 14px;color:rgba(255,255,255,0.35)}
.site-foot a:hover{color:#fff}
.site-foot a:focus-visible{outline:2px solid rgba(180,210,255,0.9);outline-offset:2px;border-radius:4px}
@media(max-width:560px){.site-foot{flex-direction:column-reverse;justify-content:center}}
`

// The closing line lights up word by word as the page reaches its end.
export default function SiteFooter() {
  const footerRef = useRef(null)

  useGSAP(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const lit = SplitText.create(footerRef.current.querySelector('p'), { type: 'words' })
    gsap.fromTo(lit.words, { opacity: 0.16 }, { opacity: 1, ease: 'none', stagger: 0.5, scrollTrigger: { trigger: footerRef.current, start: 'top 95%', end: 'bottom bottom', scrub: 0.4 } })
  }, { scope: footerRef })

  return (
    <footer ref={footerRef} style={{ position: 'relative', overflowX: 'clip' }}>
      <style>{CSS}</style>
      <div style={{ maxWidth: '1120px', margin: '0 auto', padding: 'clamp(96px, 14vh, 160px) clamp(20px, 8vw, 160px) 0', boxSizing: 'content-box', width: 'calc(100% - 2 * clamp(20px, 8vw, 160px))' }}>
        <p style={{ fontFamily: FONT, fontSize: 'clamp(26px, 3vw, 40px)', lineHeight: 1.2, color: 'rgba(237,240,247,0.6)', margin: 0, textAlign: 'center' }}>
          Systems thinking and visual craft, <span style={{ color: '#fff' }}>shaped in code.</span>
        </p>
      </div>
      <div className="site-foot">
        <span>© 2026 Finnick Chen</span>
        <nav aria-label="Contact">
          {LINKS.map(([label, href]) => (
            <a key={label} href={href} {...(href.startsWith('mailto:') ? {} : { target: '_blank', rel: 'noopener noreferrer' })}>{label}</a>
          ))}
        </nav>
      </div>
    </footer>
  )
}
