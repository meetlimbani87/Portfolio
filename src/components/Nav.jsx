import { useCallback, useEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import { getLenis } from '../lib/smoothScroll'
import './Nav.css'

const links = ['about', 'work', 'experience', 'contact']

export default function Nav({ ready }) {
  const bar = useRef(null)
  const [open, setOpen] = useState(false)
  const [current, setCurrent] = useState('')
  const [theme, setTheme] = useState(() => document.documentElement.dataset.theme || 'dark')

  const wash = useRef(null)
  const busy = useRef(false)

  // Dark -> light: a sun rises from the button and its light floods the page. Light -> dark: a night sky with stars closes in.
  // The theme itself flips while the wash covers the screen, so the swap is never seen as a jump.
  const toggleTheme = (e) => {
    if (busy.current) return
    const next = theme === 'dark' ? 'light' : 'dark'
    const apply = () => {
      document.documentElement.dataset.theme = next
      try { localStorage.setItem('theme', next) } catch { /* private mode */ }
      setTheme(next)
    }
    const el = wash.current
    if (!el || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return apply()
    busy.current = true
    const r = e.currentTarget.getBoundingClientRect()
    const x = r.left + r.width / 2, y = r.top + r.height / 2
    const reach = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y)) + 40
    el.className = `theme-wash is-${next}`
    el.style.setProperty('--x', `${x}px`)
    el.style.setProperty('--y', `${y}px`)
    const rays = el.querySelector('.wash-rays')
    gsap.timeline({ onComplete: () => { busy.current = false; gsap.set(el, { display: 'none' }) } })
      .set(el, { display: 'block', opacity: 1, clipPath: `circle(0px at ${x}px ${y}px)` })
      .set(rays, { rotation: 0, scale: 0.4, opacity: 0 })
      .to(el, { clipPath: `circle(${reach}px at ${x}px ${y}px)`, duration: 0.85, ease: 'power2.in' })
      .to(rays, { rotation: next === 'light' ? 70 : 0, scale: 1.6, opacity: next === 'light' ? 1 : 0, duration: 1.1, ease: 'power1.out' }, 0)
      .add(apply, 0.85)
      .to(el, { opacity: 0, duration: 0.8, ease: 'power1.inOut' }, 0.9)
  }

  // nav joins the intro after the hero text
  useEffect(() => {
    if (ready) gsap.fromTo('.nav', { opacity: 0, y: -20 }, { opacity: 1, y: 0, duration: 1, delay: 0.6, ease: 'power3.out', clearProps: 'transform' })
  }, [ready])

  useEffect(() => {
    const lenis = getLenis()
    const onScroll = ({ progress }) => gsap.set(bar.current, { scaleX: progress })
    lenis?.on('scroll', onScroll)
    return () => lenis?.off('scroll', onScroll)
  }, [])

  // highlight the section that is currently in view
  useEffect(() => {
    const onScroll = () => {
      const mid = window.innerHeight * 0.45
      let found = ''
      for (const id of links) {
        const el = document.getElementById(id)
        if (!el) continue
        const r = el.getBoundingClientRect()
        if (r.top <= mid && r.bottom > mid) found = id
      }
      setCurrent(found)
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    onScroll()
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  // side drawer: lock page scroll while open, close on Esc or when the viewport grows to desktop
  useEffect(() => {
    const lenis = getLenis()
    if (open) lenis?.stop(); else lenis?.start()
    document.documentElement.classList.toggle('menu-open', open)
    const onKey = (e) => e.key === 'Escape' && setOpen(false)
    const mq = window.matchMedia('(min-width: 761px)')
    const onMq = () => mq.matches && setOpen(false)
    window.addEventListener('keydown', onKey)
    mq.addEventListener('change', onMq)
    return () => {
      window.removeEventListener('keydown', onKey)
      mq.removeEventListener('change', onMq)
      lenis?.start()
      document.documentElement.classList.remove('menu-open')
    }
  }, [open])

  const scrollToId = useCallback((id) => {
    // a pinned section lives inside a GSAP "pin-spacer" wrapper; aim at the wrapper so we land at the pin's start
    const el = document.getElementById(id)
    const target = el?.parentElement?.classList.contains('pin-spacer') ? el.parentElement : el
    if (target) getLenis()?.scrollTo(target, { duration: 1.6 })
  }, [])

  const go = (id) => (e) => {
    e.preventDefault()
    if (open) {
      setOpen(false)
      // let the drawer release the scroll lock before scrolling
      setTimeout(() => scrollToId(id), 60)
    } else scrollToId(id)
  }

  return (
    <header className={`nav${open ? ' is-open' : ''}`}>
      <a href="#top" className="nav-logo" data-magnetic onClick={() => setOpen(false)}>ML.</a>
      <nav className="nav-desktop" aria-label="Primary">
        {links.map((l) => (
          <a key={l} href={`#${l}`} onClick={go(l)} className={current === l ? 'is-current' : ''} data-magnetic>{l}</a>
        ))}
      </nav>
      <div className="nav-right">
      <button
        type="button" className="theme-toggle" onClick={toggleTheme} data-magnetic
        aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'} title={theme === 'dark' ? 'Light mode' : 'Dark mode'}
      >
        <svg className="ico-moon" viewBox="0 0 24 24" aria-hidden="true"><path d="M20.5 14.2A8.5 8.5 0 0 1 9.8 3.5a8.5 8.5 0 1 0 10.7 10.7z" /></svg>
        <svg className="ico-sun" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4.2" /><path d="M12 2.5v2.6M12 18.9v2.6M2.5 12h2.6M18.9 12h2.6M5.3 5.3l1.8 1.8M16.9 16.9l1.8 1.8M5.3 18.7l1.8-1.8M16.9 7.1l1.8-1.8" /></svg>
      </button>
      <button
        type="button" className="nav-toggle" aria-label={open ? 'Close menu' : 'Open menu'}
        aria-expanded={open} aria-controls="side-nav" onClick={() => setOpen((o) => !o)}
      >
        <span /><span />
      </button>
      </div>
      <div className="nav-progress" ref={bar} />
      <div className="theme-wash" ref={wash} aria-hidden="true"><div className="wash-rays" /><div className="wash-core" /></div>

      <div className="side-backdrop" onClick={() => setOpen(false)} aria-hidden="true" />
      <aside className="side-nav" id="side-nav" aria-hidden={!open} inert={!open}>
        <span className="eyebrow">Menu</span>
        <nav aria-label="Mobile">
          {links.map((l, i) => (
            <a key={l} href={`#${l}`} onClick={go(l)} className={current === l ? 'is-current' : ''} style={{ '--i': i }}>
              <span>{String(i + 1).padStart(2, '0')}</span>{l}
            </a>
          ))}
        </nav>
        <a className="side-mail" href="mailto:meetlimbani87@gmail.com">meetlimbani87@gmail.com</a>
      </aside>
    </header>
  )
}
