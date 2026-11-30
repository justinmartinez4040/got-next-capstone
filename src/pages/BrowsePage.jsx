import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { listEvents } from '../lib/events.js'
import { formatEventTime, isEnded } from '../lib/format.js'
import { useLive } from '../lib/live.js'
import Highlight from '../components/Highlight.jsx'
import Tags from '../components/Tags.jsx'
import DiscRing from '../components/DiscRing.jsx'
import { ErrorState, Loading } from '../components/States.jsx'

const FILTERS = [
  { key: 'all', label: 'Everything', test: () => true },
  { key: 'now', label: 'Happening now', test: (e, now) => Date.parse(e.starts_at) <= now },
  { key: 'later', label: 'Coming up', test: (e, now) => Date.parse(e.starts_at) > now },
  { key: 'queue', label: 'Has a queue', test: (e) => e.queue_enabled },
]

// The big number on a card. Bumps briefly whenever the live count changes.
function CardCount({ count }) {
  const previous = useRef(count)
  const [bump, setBump] = useState(false)
  useEffect(() => {
    if (previous.current !== count) setBump(true)
    previous.current = count
  }, [count])
  return (
    <span
      className={`card__num${bump ? ' is-bumping' : ''}`}
      data-testid="row-count"
      onAnimationEnd={() => setBump(false)}
    >
      {count ?? 0}
    </span>
  )
}

function EventRow({ event }) {
  return (
    <li className="card-item" data-testid="event-row" data-event-id={event.id}>
      <Link to={`/e/${event.id}`} className="card">
        <span className="card__top">
          <span className="eyebrow card__eyebrow">
            {Date.parse(event.starts_at) <= Date.now() ? 'On now' : 'Coming up'}
          </span>
          <Tags event={event} ended={isEnded(event)} testIdPrefix="row-" />
        </span>
        <strong className="card__name" data-testid="row-name">{event.name}</strong>
        <span className="card__meta">
          <span data-testid="row-place">{event.place}</span>
          <span aria-hidden="true" className="card__dot"> / </span>
          <span data-testid="row-time">{formatEventTime(event.starts_at)}</span>
        </span>
        <span className="card__count">
          <CardCount count={event.crowd_count} />
          <span className="card__label">here now</span>
        </span>
      </Link>
    </li>
  )
}


/* global __HERO_MEDIA__ */
const HERO_MEDIA = typeof __HERO_MEDIA__ === 'string' ? __HERO_MEDIA__ : 'none'

function prefersLessMotion() {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
    document.documentElement.dataset.motion === 'off'
}

// Smooth-scrolls to an element on this page and moves focus there.
function scrollToId(id) {
  const target = document.getElementById(id)
  if (!target) return
  target.scrollIntoView({ behavior: prefersLessMotion() ? 'auto' : 'smooth', block: 'start' })
  target.focus({ preventScroll: true })
}

function TopEvents({ events, failed }) {
  if (failed) return <p className="toplist__note">Couldn't load the live list. The full list below has details.</p>
  if (events === null) return <p className="toplist__note">Counting heads…</p>
  if (events.length === 0) {
    return (
      <p className="toplist__note">
        Quiet right now. <Link to="/new">Start something</Link> and be the first name up here.
      </p>
    )
  }
  return (
    <ol className="toplist" data-testid="hero-top-events">
      {events.slice(0, 4).map((event) => (
        <li key={event.id}>
          <Link to={`/e/${event.id}`} className="toplist__link" data-testid="hero-top-event">
            <span className="toplist__name">{event.name}</span>
            <span className="toplist__count">
              {event.crowd_count ?? 0}
              <span className="toplist__unit"> here</span>
            </span>
          </Link>
        </li>
      ))}
    </ol>
  )
}

function Hero({ events, failed }) {
  return (
    <div className="hero-shell">
      <section className={`hero hero--${HERO_MEDIA}`} aria-labelledby="hero-title" data-testid="hero">
        {HERO_MEDIA === 'video' && (
          <video className="hero__media" src="/hero.mp4" autoPlay muted loop playsInline aria-hidden="true" />
        )}
        {HERO_MEDIA === 'image' && <img className="hero__media" src="/hero.jpg" alt="" />}
        {HERO_MEDIA !== 'none' && <div className="hero__shade" aria-hidden="true" />}
        <div className="grain" aria-hidden="true" />

        <div className="wrap hero__inner">
          <h1 className="hero__title" id="hero-title">CrowdCall</h1>
          <div className="hero__body">
            <div className="hero__list">
              <p className="eyebrow eyebrow--light"><span className="live-dot" aria-hidden="true" />Biggest crowds right now</p>
              <TopEvents events={events} failed={failed} />
            </div>
            <div className="hero__disc">
              <div className="disc-wrap">
                <DiscRing text="Find an event / see the crowd / find an event / see the crowd / " />
                <a
                  href="#all-events"
                  className="disc"
                  data-testid="find-event-disc"
                  onClick={(e) => { e.preventDefault(); scrollToId('all-events') }}
                >
                  <span className="disc__label">Find an event</span>
                </a>
              </div>
            </div>
          </div>
        </div>

        <a
          href="#all-events"
          className="hero__scroll"
          onClick={(e) => { e.preventDefault(); scrollToId('all-events') }}
        >
          Scroll
          <span className="hero__scroll-line" aria-hidden="true" />
        </a>
      </section>
    </div>
  )
}

function HowItWorks() {
  return (
    <section className="wrap how" id="how-it-works" tabIndex={-1} aria-labelledby="how-title">
      <div className="panel">
        <p className="eyebrow eyebrow--cream">How it works</p>
        <h2 className="panel__title" id="how-title">From "is anyone there?" to "I'm going" in three steps.</h2>
        <ol className="steps">
          <li className="steps__item">
            <span className="steps__num" aria-hidden="true">01</span>
            <h3 className="steps__title">Make it</h3>
            <p>Name, place, time. Public if you want strangers to find it, private if it's link only.</p>
          </li>
          <li className="steps__item">
            <span className="steps__num" aria-hidden="true">02</span>
            <h3 className="steps__title">Send the link</h3>
            <p>Anyone can open it. No account, no app to install, no approval.</p>
          </li>
          <li className="steps__item">
            <span className="steps__num" aria-hidden="true">03</span>
            <h3 className="steps__title">Watch it fill up</h3>
            <p>People tap check in when they get there. The number climbs live, so the next person knows it's worth it.</p>
          </li>
        </ol>
        <Link to="/new" className="pill pill--cream pill--lg">Start an event</Link>
      </div>
    </section>
  )
}

export default function BrowsePage() {
  const [events, setEvents] = useState(null)
  const [error, setError] = useState(null)
  const [filter, setFilter] = useState('all')
  const seq = useRef(0)
  const location = useLocation()

  // /#how-it-works (from the top bar) lands on that section.
  useEffect(() => {
    if (location.hash) scrollToId(location.hash.slice(1))
  }, [location.hash])

  // Live refreshes keep the last good list if one request fails; only the
  // first load (or a manual retry) shows the error state.
  const load = useCallback(async ({ showErrors = false } = {}) => {
    const n = ++seq.current
    try {
      const data = await listEvents()
      if (n !== seq.current) return
      setEvents(data)
      setError(null)
    } catch (err) {
      if (showErrors && n === seq.current) setError(err.message)
    }
  }, [])

  useEffect(() => { load({ showErrors: true }) }, [load])

  useLive(load, {
    key: 'browse',
    enabled: events !== null,
    tables: [{ table: 'check_ins' }, { table: 'events' }],
  })

  const now = Date.now()
  const active = FILTERS.find((f) => f.key === filter)
  const shown = events ? events.filter((e) => active.test(e, now)) : []

  return (
    <div className="browse">
      <Hero events={events} failed={Boolean(error)} />

      <div className="browse__list" id="all-events" tabIndex={-1}>
      <section className="wrap browse__head">
        <p className="eyebrow"><span className="live-dot" aria-hidden="true" />Live now</p>
        <h2 className="display">Events worth <Highlight>showing up</Highlight> for</h2>
        <p className="lead">Sorted by who's actually there. The numbers update on their own, so no need to refresh.</p>
      </section>

      {error && (
        <ErrorState
          title="Couldn't load events."
          message={error}
          onRetry={() => { setError(null); setEvents(null); load({ showErrors: true }) }}
        />
      )}

      {!events && !error && <Loading />}

      {events && events.length === 0 && (
        <section className="wrap state state--empty" data-testid="browse-empty">
          <p className="eyebrow">Quiet out there</p>
          <p className="state__title">Nothing happening right now.</p>
          <p className="state__text">No events yet. Start one and be the first.</p>
          <Link to="/new" className="btn btn--primary">Start an event</Link>
        </section>
      )}

      {events && events.length > 0 && (
        <section className="wrap" aria-label="Open events">
          <div className="chips" role="group" aria-label="Filter events">
            {FILTERS.map((f) => (
              <button
                key={f.key}
                type="button"
                className="chip"
                aria-pressed={filter === f.key}
                onClick={() => setFilter(f.key)}
                data-testid={`filter-${f.key}`}
              >
                {f.label}
              </button>
            ))}
            <span className="chips__count">{events.length} open</span>
          </div>

          {shown.length === 0 ? (
            <div className="state state--inline">
              <p className="state__text">Nothing in this pile right now. Try another filter.</p>
            </div>
          ) : (
            <ul className="event-list" data-testid="event-list">
              {shown.map((event) => (
                <EventRow key={event.id} event={event} />
              ))}
            </ul>
          )}
        </section>
      )}
      </div>

      <HowItWorks />
    </div>
  )
}
