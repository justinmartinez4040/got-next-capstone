import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { closeEvent, deleteEvent, getEvent, updateEvent } from '../lib/events.js'
import { formatEventTime, fromLocalInputValue, isEnded, toLocalInputValue } from '../lib/format.js'
import EventFields, { EMPTY_EVENT, validateEvent } from '../components/EventFields.jsx'
import Highlight from '../components/Highlight.jsx'
import { ErrorState, Loading } from '../components/States.jsx'
import NotFound from './NotFound.jsx'

function valuesFrom(event) {
  return {
    name: event.name,
    place: event.place,
    startsAt: toLocalInputValue(event.starts_at),
    endTime: event.end_time ? toLocalInputValue(event.end_time) : '',
    isPublic: event.is_public !== false,
    queueEnabled: Boolean(event.queue_enabled),
  }
}

export default function EditEventPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  // undefined = loading, null = not found, object = the event as loaded
  const [original, setOriginal] = useState(undefined)
  const [values, setValues] = useState(EMPTY_EVENT)
  const [loadError, setLoadError] = useState(null)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState(null)

  useEffect(() => {
    let cancelled = false
    setOriginal(undefined)
    setLoadError(null)
    getEvent(id)
      .then((event) => {
        if (cancelled) return
        if (!event) return setOriginal(null)
        setOriginal(event)
        setValues(valuesFrom(event))
      })
      .catch((err) => { if (!cancelled) setLoadError(err.message) })
    return () => { cancelled = true }
  }, [id])

  if (loadError) return <ErrorState title="Couldn't load the event." message={loadError} />
  if (original === undefined) return <Loading />
  if (original === null) return <NotFound />

  const before = valuesFrom(original)
  const ended = isEnded(original)

  async function handleSubmit(e) {
    e.preventDefault()
    const problem = validateEvent(values)
    if (problem) {
      setError(problem)
      return
    }
    // Only send what changed, so untouched fields are never rewritten.
    const changes = {}
    if (values.name.trim() !== before.name) changes.name = values.name
    if (values.place.trim() !== before.place) changes.place = values.place
    if (values.startsAt !== before.startsAt) changes.startsAt = fromLocalInputValue(values.startsAt)
    if (values.endTime !== before.endTime) changes.endTime = fromLocalInputValue(values.endTime)
    if (values.isPublic !== before.isPublic) changes.isPublic = values.isPublic
    if (values.queueEnabled !== before.queueEnabled) changes.queueEnabled = values.queueEnabled

    setSaving(true)
    setError(null)
    try {
      const found = await updateEvent(id, changes)
      if (!found) return setOriginal(null)
      navigate(`/e/${id}`)
    } catch (err) {
      setError(`Could not save changes: ${err.message}`)
      setSaving(false)
    }
  }

  async function handleClose() {
    if (!window.confirm(`End "${original.name}" now? Nobody can check in after this, and it drops out of browse.`)) return
    setSaving(true)
    setError(null)
    try {
      const found = await closeEvent(id)
      if (!found) return setOriginal(null)
      navigate(`/e/${id}`)
    } catch (err) {
      setError(`Could not end the event: ${err.message}`)
      setSaving(false)
    }
  }

  async function handleDelete() {
    const n = original.crowd_count
    const message = `Delete "${original.name}"? This also removes its ${n} check-in${n === 1 ? '' : 's'}. This can't be undone.`
    if (!window.confirm(message)) return

    setSaving(true)
    setError(null)
    try {
      const found = await deleteEvent(id)
      if (!found) return setOriginal(null)
      navigate('/')
    } catch (err) {
      setError(`Could not delete the event: ${err.message}`)
      setSaving(false)
    }
  }

  return (
    <section className="wrap page form-page">
      <p className="eyebrow">Host tools</p>
      <h1 className="display"><Highlight>Edit</Highlight> event</h1>
      <p className="lead">Changes show up on the shared link right away. The count and check-ins stay put.</p>

      <form className="form" onSubmit={handleSubmit} noValidate>
        <EventFields values={values} onChange={setValues} disabled={saving} />
        {error && <p className="form-error" role="alert">{error}</p>}
        <div className="form-actions">
          <button type="submit" className="btn btn--primary btn--lg" disabled={saving}>
            {saving ? 'Saving…' : 'Save changes'}
          </button>
          <Link to={`/e/${id}`} className="text-link">Cancel</Link>
        </div>
      </form>

      <section className="danger-zone" aria-labelledby="danger-title">
        <p className="eyebrow">Careful</p>
        <h2 className="section-title" id="danger-title">Wrap it up</h2>
        <div className="danger-zone__row">
          {ended ? (
            <p className="state__text" data-testid="edit-ended-note">
              This event has ended{original.closed_at ? ` (closed ${formatEventTime(original.closed_at)})` : ''}. No new check-ins.
            </p>
          ) : (
            <div>
              <button type="button" className="btn" onClick={handleClose} disabled={saving}>End event</button>
              <p className="hint">Stops check-ins now and hides it from browse. The final count stays visible.</p>
            </div>
          )}
          <div>
            <button type="button" className="btn btn--danger" onClick={handleDelete} disabled={saving}>
              Delete event
            </button>
            <p className="hint">Gone for good, check-ins included.</p>
          </div>
        </div>
      </section>
    </section>
  )
}
