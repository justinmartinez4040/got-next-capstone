import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { createEvent } from '../lib/events.js'
import { fromLocalInputValue } from '../lib/format.js'
import EventFields, { EMPTY_EVENT, validateEvent } from '../components/EventFields.jsx'
import Highlight from '../components/Highlight.jsx'

export default function NewEventPage() {
  const navigate = useNavigate()
  const [values, setValues] = useState(EMPTY_EVENT)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState(null)

  async function handleSubmit(e) {
    e.preventDefault()
    const problem = validateEvent(values)
    if (problem) {
      setError(problem)
      return
    }
    setSaving(true)
    setError(null)
    try {
      const id = await createEvent({
        name: values.name,
        place: values.place,
        startsAt: fromLocalInputValue(values.startsAt),
        endTime: fromLocalInputValue(values.endTime),
        isPublic: values.isPublic,
        queueEnabled: values.queueEnabled,
      })
      navigate(`/e/${id}`)
    } catch (err) {
      setError(`Could not create the event: ${err.message}`)
      setSaving(false)
    }
  }

  return (
    <section className="wrap page form-page">
      <p className="eyebrow">New event</p>
      <h1 className="display">Start something. People <Highlight>show up</Highlight>.</h1>
      <p className="lead">Takes about twenty seconds. You'll get a link to send around.</p>
      <form className="form" onSubmit={handleSubmit} noValidate>
        <EventFields values={values} onChange={setValues} disabled={saving} />
        {error && <p className="form-error" role="alert">{error}</p>}
        <div className="form-actions">
          <button type="submit" className="btn btn--primary btn--lg" disabled={saving}>
            {saving ? 'Creating…' : 'Create event'}
          </button>
        </div>
      </form>
    </section>
  )
}
