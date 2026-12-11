// The form fields shared by "New event" and "Edit event".
// Labels stay short ("Name", "Place", "Date & time") so screen readers and
// tests find each field by its real label; hints live in aria-describedby.

export const EMPTY_EVENT = {
  name: '',
  place: '',
  startsAt: '',
  endTime: '',
  isPublic: true,
  queueEnabled: false,
}

// Returns the first problem as a friendly sentence, or null if it's fine.
export function validateEvent(values) {
  if (!values.name.trim()) return 'Your event needs a name. Even "Pickup at 7" works.'
  if (!values.place.trim()) return "Where's it happening? Add a place."
  if (!values.startsAt) return 'Pick a date and time so people know when to show up.'
  if (values.endTime && new Date(values.endTime) <= new Date(values.startsAt)) {
    return 'The end time has to be after the start time.'
  }
  return null
}

export default function EventFields({ values, onChange, disabled }) {
  const set = (key) => (e) => onChange({ ...values, [key]: e.target.value })

  return (
    <fieldset className="fields" disabled={disabled}>
      <div className="field">
        <label htmlFor="ev-name">Name</label>
        <input
          id="ev-name" name="name" autoComplete="off" aria-required="true"
          aria-describedby="ev-name-hint" value={values.name} onChange={set('name')}
        />
        <p className="hint" id="ev-name-hint">What's going on? Keep it short.</p>
      </div>

      <div className="field">
        <label htmlFor="ev-place">Place</label>
        <input
          id="ev-place" name="place" autoComplete="off" aria-required="true"
          aria-describedby="ev-place-hint" value={values.place} onChange={set('place')}
        />
        <p className="hint" id="ev-place-hint">A spot people would recognize, like "Archbold Gym, court 2".</p>
      </div>

      <div className="field-row">
        <div className="field">
          <label htmlFor="ev-starts">Date & time</label>
          <input
            id="ev-starts" name="starts_at" type="datetime-local" aria-required="true"
            value={values.startsAt} onChange={set('startsAt')}
          />
        </div>
        <div className="field">
          <label htmlFor="ev-ends">Ends at (optional)</label>
          <input
            id="ev-ends" name="end_time" type="datetime-local" aria-describedby="ev-ends-hint"
            value={values.endTime} onChange={set('endTime')}
          />
          <p className="hint" id="ev-ends-hint">It closes itself at this time. Leave it blank to close it by hand.</p>
        </div>
      </div>

      <fieldset className="field">
        <legend>Who can find it?</legend>
        <div className="choices">
          <label className="choice">
            <input
              type="radio" name="visibility" value="public"
              checked={values.isPublic} onChange={() => onChange({ ...values, isPublic: true })}
            />
            <span className="choice__name">Public</span>
            <span className="choice__hint">Shows up in browse</span>
          </label>
          <label className="choice">
            <input
              type="radio" name="visibility" value="private"
              checked={!values.isPublic} onChange={() => onChange({ ...values, isPublic: false })}
            />
            <span className="choice__name">Private</span>
            <span className="choice__hint">Link only</span>
          </label>
        </div>
      </fieldset>

      <div className="field toggle">
        <input
          type="checkbox" id="ev-queue" name="queue_enabled" aria-describedby="ev-queue-hint"
          checked={values.queueEnabled} onChange={(e) => onChange({ ...values, queueEnabled: e.target.checked })}
        />
        <div>
          <label htmlFor="ev-queue">Turn on the queue</label>
          <p className="hint" id="ev-queue-hint">
            Check-ins also go into a timestamped, first-come list everyone can see. Handy for pickup games and sign-up lines.
          </p>
        </div>
      </div>
    </fieldset>
  )
}
