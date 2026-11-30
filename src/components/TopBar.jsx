import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import { readStorage, writeStorage } from '../lib/storage.js'

const MOTION_KEY = 'crowdcall.motion'

// Motion on/off. Off adds data-motion="off" to <html>, which stops the
// grain drift, ring rotation, and pulses (same as prefers-reduced-motion).
function useMotionSetting() {
  const [on, setOn] = useState(() => readStorage(MOTION_KEY) !== 'off')
  useEffect(() => {
    document.documentElement.dataset.motion = on ? 'on' : 'off'
    writeStorage(MOTION_KEY, on ? 'on' : 'off')
  }, [on])
  return [on, setOn]
}

function MotionToggle({ on, setOn, className = '' }) {
  return (
    <button
      type="button"
      className={`toggle-pill ${className}`}
      aria-pressed={on}
      onClick={() => setOn(!on)}
      data-testid="motion-toggle"
    >
      <span className="toggle-pill__knob" aria-hidden="true" />
      Motion
    </button>
  )
}

export default function TopBar() {
  const [motionOn, setMotionOn] = useMotionSetting()
  const [menuOpen, setMenuOpen] = useState(false)
  const menuButton = useRef(null)
  const closeButton = useRef(null)
  const location = useLocation()

  // Close the phone menu whenever the page changes.
  useEffect(() => { setMenuOpen(false) }, [location.pathname, location.hash])

  useEffect(() => {
    if (!menuOpen) return undefined
    const button = menuButton.current
    closeButton.current?.focus()
    document.body.style.overflow = 'hidden'
    const onKey = (e) => { if (e.key === 'Escape') setMenuOpen(false) }
    document.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = ''
      document.removeEventListener('keydown', onKey)
      button?.focus()
    }
  }, [menuOpen])

  return (
    <header className="topbar">
      <div className="wrap topbar__inner">
        <Link to="/" className="brand" aria-label="CrowdCall home">
          Crowd<span className="brand__call">Call</span>
        </Link>

        <nav className="topnav" aria-label="Main">
          <NavLink to="/" end className="topnav__link">Browse</NavLink>
          <Link to="/#how-it-works" className="topnav__link">How it works</Link>
        </nav>

        <div className="topbar__actions">
          <MotionToggle on={motionOn} setOn={setMotionOn} className="topbar__toggle" />
          <Link to="/new" className="pill pill--cream" data-testid="new-event-link">New event</Link>
          <button
            ref={menuButton}
            type="button"
            className="menu-button"
            aria-expanded={menuOpen}
            aria-controls="site-menu"
            onClick={() => setMenuOpen(true)}
          >
            <span className="menu-button__lines" aria-hidden="true"><span /><span /></span>
            Menu
          </button>
        </div>
      </div>

      {menuOpen && (
        <div className="menu-overlay" id="site-menu" role="dialog" aria-modal="true" aria-label="Site menu">
          <div className="wrap menu-overlay__top">
            <span className="brand brand--light">Crowd<span className="brand__call">Call</span></span>
            <button ref={closeButton} type="button" className="menu-overlay__close" onClick={() => setMenuOpen(false)}>
              Close
            </button>
          </div>
          <nav className="wrap menu-overlay__nav" aria-label="Menu">
            <Link to="/" onClick={() => setMenuOpen(false)}>Browse</Link>
            <Link to="/new" onClick={() => setMenuOpen(false)}>New event</Link>
            <Link to="/#how-it-works" onClick={() => setMenuOpen(false)}>How it works</Link>
          </nav>
          <div className="wrap menu-overlay__foot">
            <MotionToggle on={motionOn} setOn={setMotionOn} className="toggle-pill--light" />
          </div>
        </div>
      )}
    </header>
  )
}
