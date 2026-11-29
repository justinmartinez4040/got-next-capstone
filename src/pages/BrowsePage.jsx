import { useCallback, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { listEvents } from '../lib/events.js'
import { formatEventTime, isEnded } from '../lib/format.js'
import { useLive } from '../lib/live.js'
import Highlight from '../components/Highlight.jsx'
import Tags from '../components/Tags.jsx'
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

export default function BrowsePage() {
  const [events, setEvents] = useState(null)
  const [error, setError] = useState(null)
  const [filter, setFilter] = useState('all')
  const seq = useRef(0)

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
    <div className="page browse">
      <section className="wrap browse__head">
        <p className="eyebrow"><span className="live-dot" aria-hidden="true" />Live now</p>
        <h1 className="display">Events worth <Highlight>showing up</Highlight> for</h1>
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
  )
}
