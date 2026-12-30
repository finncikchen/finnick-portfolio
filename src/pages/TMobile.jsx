import Header from '../components/Header'
import SiteFooter from '../components/SiteFooter'
import homeBg from '../assets/images/home-bg.webp'
import film from '../assets/images/thoth/film.mp4'
import poster from '../assets/images/thoth/poster.jpg'

const F = '"Manrope", "Inter", sans-serif'
const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches

// The film on its own until the case study is written
export default function TMobile() {
  return (
    <div style={{ position: 'relative', background: '#07090f', color: '#edf0f7', fontFamily: F, minHeight: '100vh' }}>
      {/* same curtain backdrop and darkness as the home page */}
      <div style={{ position: 'fixed', inset: 0, pointerEvents: 'none', backgroundImage: `url(${homeBg})`, backgroundSize: 'cover', backgroundPosition: 'center', opacity: 0.55, filter: 'brightness(1.3)' }} />
      <div style={{ position: 'fixed', inset: 0, pointerEvents: 'none', background: 'rgba(2,4,12,0.82)' }} />
      <div style={{ position: 'relative' }}>
        <Header />
        {/* as wide as the home covers, unless that would push the title off the screen */}
        <main style={{ width: 'min(1120px, 100% - 2 * clamp(20px, 8vw, 160px), max(280px, (100dvh - 220px) * 16 / 9))', margin: '0 auto', paddingTop: 'clamp(16px, 3vh, 32px)' }}>
          <video src={film} poster={poster} autoPlay={!calm} muted loop playsInline controls preload="auto" aria-label="Thoth, a home internet assistant, helping someone fix a weak signal"
            style={{ display: 'block', width: '100%', aspectRatio: '16 / 9', borderRadius: 10 }} />
          <h1 style={{ fontWeight: 500, fontSize: 'clamp(20px, 2vw, 26px)', lineHeight: 1.2, letterSpacing: '-0.015em', margin: 0, padding: '22px 2px 0' }}>T-Mobile · Thoth</h1>
        </main>
        <SiteFooter />
      </div>
    </div>
  )
}
