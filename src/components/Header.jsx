import { useState, useRef, useEffect } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { CASE_ORDER } from './CaseKit'
import useBackdropTone from './useBackdropTone'
import logo from '../assets/images/logo.svg'
import avatar from '../assets/images/avatar-face.webp'

const SANS = '"Manrope", "Inter", sans-serif'
const EMAIL = 'c4han@uw.edu'

function IconMail() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <rect x="2" y="4" width="20" height="16" rx="2"/><path d="m2 7 10 7 10-7"/>
    </svg>
  )
}
function IconLinkedIn() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor">
      <path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-4 0v7h-4v-7a6 6 0 0 1 6-6zM2 9h4v12H2z"/>
      <circle cx="4" cy="4" r="2"/>
    </svg>
  )
}
function IconFile() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
      <polyline points="14,2 14,8 20,8"/>
    </svg>
  )
}
function IconCopy({ done }) {
  return done ? (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="20 6 9 17 4 12"/>
    </svg>
  ) : (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>
    </svg>
  )
}
function IconArrow() {
  return (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <line x1="7" y1="17" x2="17" y2="7"/><polyline points="7 7 17 7 17 17"/>
    </svg>
  )
}

function EmailRow({ onClose }) {
  const [hovered, setHovered] = useState(false)
  const [copied, setCopied] = useState(false)

  const handleCopy = (e) => {
    e.preventDefault()
    navigator.clipboard.writeText(EMAIL)
    setCopied(true)
    setTimeout(() => setCopied(false), 1800)
  }

  return (
    <div
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onClick={handleCopy}
      style={{
        display: 'flex', alignItems: 'center', gap: 12,
        padding: '10px 12px', borderRadius: 8, cursor: 'pointer',
        background: hovered ? 'rgb(var(--ink) / 0.07)' : 'transparent',
        transition: 'background 0.15s', marginBottom: 2,
      }}
    >
      <div style={{ color: 'rgb(var(--ink) / 0.6)', flexShrink: 0 }}><IconMail /></div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontFamily: SANS, fontSize: 13, fontWeight: 500, color: 'rgb(var(--ink) / 0.94)' }}>Email</div>
        <div style={{ fontFamily: SANS, fontSize: 11, color: 'rgb(var(--ink) / 0.62)', marginTop: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{EMAIL}</div>
      </div>
      <div style={{ color: copied ? 'var(--ok)' : 'rgb(var(--ink) / 0.5)', flexShrink: 0, opacity: hovered ? 1 : 0, transition: 'opacity 0.15s' }}>
        <IconCopy done={copied} />
      </div>
    </div>
  )
}

function LinkRow({ icon, label, sub, href, onClose }) {
  const [hovered, setHovered] = useState(false)
  return (
    <a
      href={href} target="_blank" rel="noreferrer"
      onClick={onClose}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        display: 'flex', alignItems: 'center', gap: 12,
        padding: '10px 12px', borderRadius: 8,
        textDecoration: 'none',
        background: hovered ? 'rgb(var(--ink) / 0.07)' : 'transparent',
        transition: 'background 0.15s', marginBottom: 2,
      }}
    >
      <div style={{ color: 'rgb(var(--ink) / 0.6)', flexShrink: 0 }}>{icon}</div>
      <div style={{ flex: 1 }}>
        <div style={{ fontFamily: SANS, fontSize: 13, fontWeight: 500, color: 'rgb(var(--ink) / 0.94)' }}>{label}</div>
        <div style={{ fontFamily: SANS, fontSize: 11, color: 'rgb(var(--ink) / 0.62)', marginTop: 1 }}>{sub}</div>
      </div>
      <div style={{ color: 'rgb(var(--ink) / 0.5)', flexShrink: 0, opacity: hovered ? 1 : 0, transition: 'opacity 0.15s' }}>
        <IconArrow />
      </div>
    </a>
  )
}

// Floating "All Work" pill on case studies, shown once the page header has scrolled away.
function CaseNav() {
  const { pathname } = useLocation()
  const i = CASE_ORDER.findIndex(([to]) => to === pathname)
  const [shown, setShown] = useState(false)
  const ref = useRef(null)
  const tone = useBackdropTone(ref, `${pathname}${shown}`)
  useEffect(() => {
    const onScroll = () => setShown(window.scrollY > 240)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [pathname])
  if (i < 0) return null
  const item = { display: 'flex', alignItems: 'center', gap: 6, padding: '7.25px 16px 7.25px 14px', color: 'rgb(var(--ink) / 0.94)', textDecoration: 'none', fontFamily: SANS, fontSize: 13, borderRadius: 100, transition: 'background 0.2s', whiteSpace: 'nowrap' }
  const on = e => { e.currentTarget.style.background = 'rgb(var(--ink) / 0.07)' }, off = e => { e.currentTarget.style.background = 'transparent' }
  return (
    <nav ref={ref} className="glass" data-tone={tone} aria-label="Case study navigation" style={{
      position: 'fixed', top: 22, left: 'clamp(16px, 4vw, 52px)', zIndex: 100, display: 'flex', alignItems: 'center', padding: 3,
      borderRadius: 999,
      opacity: shown ? 1 : 0, transform: shown ? 'none' : 'translateY(-8px)', pointerEvents: shown ? 'auto' : 'none',
      transition: 'opacity 0.25s ease, transform 0.25s ease',
    }}>
      <Link to="/" aria-label="All work" style={item} onMouseEnter={on} onMouseLeave={off} tabIndex={shown ? 0 : -1}>
        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M19 12H5M12 5l-7 7 7 7"/></svg>
        All Work
      </Link>
    </nav>
  )
}

export default function Header({ minimal = false, darkLogo = false, logoColor }) {
  const [open, setOpen] = useState(false)
  const dropRef = useRef(null)
  const { pathname } = useLocation()
  const tone = useBackdropTone(dropRef, pathname)

  useEffect(() => {
    const handler = (e) => {
      if (dropRef.current && !dropRef.current.contains(e.target)) setOpen(false)
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [])

  return (
    <header style={{
      display: 'flex', alignItems: 'center', justifyContent: 'space-between',
      padding: '28px clamp(20px, 4vw, 52px)', width: '100%', position: 'relative', zIndex: 10,
    }}>
      <Link to="/" className="site-logo" style={{ display: 'flex', alignItems: 'center', flexShrink: 0 }}>
        {logoColor ? (
          <span role="img" aria-label="FINNICK" style={{ display: 'block', height: '100%', aspectRatio: '672 / 83', background: logoColor, WebkitMask: `url("${logo}") center / contain no-repeat`, mask: `url("${logo}") center / contain no-repeat` }} />
        ) : (
          <img src={logo} alt="FINNICK" style={{ height: '100%', width: 'auto', objectFit: 'contain', filter: darkLogo ? 'invert(1) brightness(0.12)' : 'none' }} />
        )}
      </Link>

      <nav className={minimal ? 'site-nav site-nav--minimal' : 'site-nav'} style={{
        display: 'flex', alignItems: 'center',
        fontFamily: SANS, fontSize: '13px', fontWeight: 400, letterSpacing: '0.04em',
        color: darkLogo ? 'rgba(0,0,0,0.5)' : 'rgba(255,255,255,0.5)',
      }}>
        {!minimal && [{ label: 'Work', to: '/' }, { label: 'About', to: '/about' }].map(item => (
          <Link key={item.label} to={item.to}
            style={{ color: 'inherit', textDecoration: 'none', transition: 'color 0.2s' }}
            onMouseEnter={e => e.currentTarget.style.color = darkLogo ? 'rgba(0,0,0,0.9)' : 'rgba(255,255,255,0.9)'}
            onMouseLeave={e => e.currentTarget.style.color = darkLogo ? 'rgba(0,0,0,0.5)' : 'rgba(255,255,255,0.5)'}
          >{item.label}</Link>
        ))}

        <CaseNav />

        {/* Contact me */}
        <div ref={dropRef} className="glass contact-pill" data-tone={tone} data-open={open} style={{ position: 'fixed', top: 22, right: 'clamp(16px, 4vw, 52px)', zIndex: 100, borderRadius: 999, padding: 3 }}>
          <button className="contact-button" aria-label="Contact me" aria-expanded={open} onClick={() => setOpen(v => !v)} style={{
            display: 'flex', alignItems: 'center', gap: 8,
            background: 'transparent', border: 0,
            borderRadius: 100,
            cursor: 'pointer', color: 'rgb(var(--ink) / var(--text))',
            fontFamily: SANS, fontSize: '13px', fontWeight: 500,
          }}>
            <img src={avatar} alt="" style={{ width: 30, height: 32.5, margin: '-4.5px 0 -2px', display: 'block' }} />
            <span className="contact-label">Contact me</span>
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"
              style={{ transform: open ? 'rotate(180deg)' : 'rotate(0)', transition: 'transform 0.2s' }}>
              <polyline points="6 9 12 15 18 9"/>
            </svg>
          </button>

          {open && (
            <div className="glass glass--panel" data-tone={tone} style={{ position: 'absolute', top: 'calc(100% + 8px)', right: 0, borderRadius: 18, padding: 6, minWidth: 256 }}>
              <EmailRow onClose={() => setOpen(false)} />
              <LinkRow icon={<IconLinkedIn />} label="LinkedIn" sub="linkedin.com/in/finnick-chen"
                href="https://www.linkedin.com/in/finnick-chen" onClose={() => setOpen(false)} />
              <LinkRow icon={<IconFile />} label="Resume" sub="View PDF"
                href="/Finnick_Chen_Resume.pdf" onClose={() => setOpen(false)} />
            </div>
          )}
        </div>
      </nav>
    </header>
  )
}
