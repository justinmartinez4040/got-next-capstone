import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { checkIn, getEvent, hasCheckedIn, listQueue } from '../lib/events.js'
import { getDeviceId } from '../lib/device.js'
import { formatClock, formatEventTime, isEnded } from '../lib/format.js'
import { useLive } from '../lib/live.js'
import Tags from '../components/Tags.jsx'
import DiscRing from '../components/DiscRing.jsx'
import { ErrorState, Loading } from '../components/States.jsx'
import NotFound from './NotFound.jsx'

const ALREADY = "You're already checked in on this device. One per person keeps the count honest."

function Queue({ entries, deviceId }) {
  return (
    <section className="queue" data-testid="queue-list" aria-labelledby="queue-title">
      <p className="eyebrow eyebrow--light">The queue / first come, first served</p>
      <h2 className="stage__title" id="queue-title">Who's next</h2>
      {entries.length === 0 ? (
        <p className="stage__text">Nobody in line yet. Check in to grab the first spot.</p>
      ) : (
        <ol className="queue__list">
          {entries.map((entry, i) => {
            const mine = entry.device_id === deviceId
            return (
              <li key={entry.id} className={`queue__entry${mine ? ' is-mine' : ''}`} data-testid="queue-entry">
                <span className="queue__pos" aria-hidden="true">{String(i + 1).padStart(2, '0')}</span>
                <span className="queue__who">
                  <span className="visually-hidden">Number {i + 1}: </span>
                  {mine ? <strong>You</strong> : 'Guest'}
                </span>
                <time className="queue__time" dateTime={entry.created_at}>{formatClock(entry.created_at)}</time>
              </li>
            )
          })}
        </ol>
      )}
    </section>
  )
}

export default function EventPage() {
  const { id } = useParams()
  const deviceId = useMemo(getDeviceId, [])
  // undefined = loading, null = not found, object = loaded
  const [event, setEvent] = useState(undefined)
  const [error, setError] = useState(null)
  const [queue, setQueue] = useState([])
  // undefined = still checking, then true / false
  const [checkedIn, setCheckedIn] = useState(undefined)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState(null)
  const [copied, setCopied] = useState(false)
  const [pulseId, setPulseId] = useState(0)
  const [, setClockTick] = useState(0)
  const seq = useRef(0)
  const lastCount = useRef(null)
  const discRef = useRef(null)

  // Reads the event (and the queue if it's on). Newer reads win: an older
  // response that arrives late is thrown away so the count never jumps back.
  const refresh = useCallback(async ({ showErrors = false } = {}) => {
    const n = ++seq.current
    try {
      const data = await getEvent(id)
      if (n !== seq.current) return
      setEvent(data)
      setError(null)
      if (data?.queue_enabled) {
        const entries = await listQueue(id)
        if (n === seq.current) setQueue(entries)
      } else {
        setQueue([])
      }
    } catch (err) {
      if (showErrors && n === seq.current) setError(err.message)
    }
  }, [id])

  useEffect(() => {
    setEvent(undefined)
    setError(null)
    setCheckedIn(undefined)
    setMessage(null)
    setCopied(false)
    lastCount.current = null
    refresh({ showErrors: true })
  }, [refresh])

  const found = Boolean(event)

  // Has this device already checked in? Asked of the database, so it holds
  // after a reload and across tabs (US-1).
  useEffect(() => {
    if (!found) return undefined
    let cancelled = false
    hasCheckedIn(id, deviceId)
      .then((yes) => { if (!cancelled) setCheckedIn(yes) })
      .catch(() => { if (!cancelled) setCheckedIn(false) })
    return () => { cancelled = true }
  }, [found, id, deviceId])

  useLive(refresh, {
    key: `event-${id}`,
    enabled: found,
    tables: [
      { table: 'check_ins', filter: `event_id=eq.${id}` },
      { table: 'events', filter: `id=eq.${id}` },
    ],
  })

  // Pulse the button and number whenever the live count changes.
  const count = event?.crowd_count
  useEffect(() => {
    if (count == null) return
    if (lastCount.current !== null && count !== lastCount.current) setPulseId((p) => p + 1)
    lastCount.current = count
  }, [count])

  // Restart the disc's pulse each time the count changes. Toggling a class
  // (instead of re-keying the button) keeps keyboard focus on it.
  useEffect(() => {
    const disc = discRef.current
    if (!pulseId || !disc) return
    disc.classList.remove('is-pulsing')
    void disc.offsetWidth
    disc.classList.add('is-pulsing')
  }, [pulseId])

  // Flip to "Ended" right when the end time passes, without waiting for a poll.
  const endTime = event?.end_time
  const serverEnded = event?.is_ended
  useEffect(() => {
    if (!endTime || serverEnded) return undefined
    const ms = Date.parse(endTime) - Date.now()
    if (ms <= 0 || ms > 2 ** 31 - 1) return undefined
    const timer = setTimeout(() => { setClockTick((t) => t + 1); refresh() }, ms + 50)
    return () => clearTimeout(timer)
  }, [endTime, serverEnded, refresh])

  if (error) {
    return <ErrorState title="Couldn't load this event." message={error} onRetry={() => refresh({ showErrors: true })} />
  }
  if (event === undefined) return <Loading />
  if (event === null) return <NotFound />

  const ended = isEnded(event)
  const shareUrl = `${window.location.origin}/e/${event.id}`
  const people = event.crowd_count ?? 0

  async function handleCheckIn() {
    if (busy) return
    if (checkedIn) {
      setMessage({ tone: 'info', text: ALREADY })
      return
    }
    setBusy(true)
    setMessage(null)
    try {
      const result = await checkIn(id, deviceId)
      if (result === 'ok') {
        setCheckedIn(true)
        setEvent((e) => (e ? { ...e, crowd_count: (e.crowd_count ?? 0) + 1 } : e))
        setMessage({ tone: 'ok', text: "You're in. Thanks for showing up." })
      } else if (result === 'duplicate') {
        setCheckedIn(true)
        setMessage({ tone: 'info', text: ALREADY })
      } else {
        setMessage({ tone: 'warn', text: 'Too late, this one just ended. No more check-ins.' })
      }
      refresh()
    } catch (err) {
      setMessage({ tone: 'error', text: `Couldn't check you in: ${err.message}` })
    } finally {
      setBusy(false)
    }
  }

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(shareUrl)
      setCopied(true)
    } catch {
      // Clipboard can be blocked; the link is still selectable in the box.
    }
  }

  const label = ended ? 'Showed up' : 'Here now'

  return (
    <div className="stage-shell">
      <article className={`stage${ended ? ' stage--ended' : ''}`}>
        <div className="grain grain--soft" aria-hidden="true" />
        <div className="wrap stage__wrap">
          <header className="stage__head">
            <p className="eyebrow eyebrow--light stage__eyebrow">
              {ended ? 'Final count' : (<><span className="live-dot" aria-hidden="true" />Live crowd</>)}
              <Tags event={event} ended={ended} />
            </p>
            <h1 className="outline-title stage__name" data-testid="event-name">{event.name}</h1>
            <p className="stage__meta">
              <span data-testid="event-place">{event.place}</span>
              <span aria-hidden="true" className="stage__sep">/</span>
              <span data-testid="event-time">{formatEventTime(event.starts_at)}</span>
              {event.end_time && (
                <>
                  <span aria-hidden="true" className="stage__sep">/</span>
                  <span data-testid="event-end-time">
                    {ended && !event.closed_at ? 'Ended ' : 'Ends '}{formatEventTime(event.end_time)}
                  </span>
                </>
              )}
            </p>
          </header>

          <section className="stage__main" aria-label="Crowd count">
            <div className="stage__count">
              <span
                key={`n-${pulseId}`}
                className={`big-count${pulseId ? ' is-bumping' : ''}`}
                data-testid="crowd-count"
              >
                {people}
              </span>
              <p className="stage__label">{label}</p>
              {!ended && people === 0 && <p className="stage__nudge">Nobody here yet. Be the first.</p>}
            </div>

            <div className="stage__action">
              <div className="disc-wrap disc-wrap--stage">
                {pulseId > 0 && <span key={`r-${pulseId}`} className="disc__ripple" aria-hidden="true" />}
                <DiscRing
                  text={ended
                    ? 'That is a wrap / final count / that is a wrap / final count / '
                    : 'Tap when you arrive / one per phone / tap when you arrive / one per phone / '}
                />
                {ended ? (
                  <div className="disc disc--ended" data-testid="ended-disc">
                    <span className="disc__label">Ended</span>
                  </div>
                ) : (
                  <button
                    ref={discRef}
                    type="button"
                    className={`disc disc--checkin${checkedIn ? ' disc--in' : ''}`}
                    data-testid="checkin-button"
                    onClick={handleCheckIn}
                    onAnimationEnd={(e) => e.currentTarget.classList.remove('is-pulsing')}
                    disabled={busy || checkedIn === undefined}
                    aria-describedby="checkin-hint"
                  >
                    <span className="disc__label">{checkedIn ? "You're in" : 'Check in'}</span>
                  </button>
                )}
              </div>
              <p className="stage__hint" id="checkin-hint">
                {ended
                  ? (checkedIn ? 'You were here. Nice.' : "This one's wrapped. No new check-ins.")
                  : (checkedIn ? 'Counted. One check-in per phone.' : "Tap it when you get there. That's it.")}
              </p>
              <p
                className={`stage__message${message ? ` is-${message.tone}` : ''}`}
                data-testid="checkin-message"
                role="status"
              >
                {message?.text}
              </p>
            </div>
          </section>

          {event.queue_enabled && <Queue entries={queue} deviceId={deviceId} />}

          <section className="stage__share" aria-labelledby="share-title">
            <p className="eyebrow eyebrow--light">Spread the word</p>
            <h2 className="stage__title" id="share-title">Send this to people</h2>
            <p className="stage__text">
              Anyone with the link can see the count{event.is_public === false ? '. This event is private, so the link is the only way in.' : ', no account needed.'}
            </p>
            <div className="share">
              <input aria-label="Shareable link" data-testid="share-link" value={shareUrl} readOnly onFocus={(e) => e.target.select()} />
              <button type="button" className="pill pill--cream" onClick={copyLink}>{copied ? 'Copied' : 'Copy link'}</button>
            </div>
            <p className="host-link">
              <span className="eyebrow eyebrow--light">Hosting this?</span>
              <Link to={`/e/${event.id}/edit`} className="pill pill--outline-light">Edit</Link>
            </p>
          </section>
        </div>
      </article>
    </div>
  )
}
