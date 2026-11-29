// One formatter for event times, used by every page so they always match.
export function formatEventTime(iso) {
  return new Date(iso).toLocaleString(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  })
}

// Clock time with seconds, for the queue list where order matters.
export function formatClock(iso) {
  return new Date(iso).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit', second: '2-digit' })
}

// Turns a stored timestamp into the "YYYY-MM-DDTHH:mm" local value a
// datetime-local input expects.
export function toLocalInputValue(iso) {
  const d = new Date(iso)
  const pad = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
}

// datetime-local gives local time with no zone; convert to a real timestamp.
export function fromLocalInputValue(value) {
  return value ? new Date(value).toISOString() : null
}

// True if the host closed it or its end time has passed. The database works
// this out too (is_ended); checking the clock here as well means an open
// page flips to "Ended" right on time instead of on the next poll.
export function isEnded(event, now = Date.now()) {
  if (!event) return false
  if (event.is_ended || event.closed_at) return true
  return Boolean(event.end_time) && Date.parse(event.end_time) <= now
}
