import { supabase } from './supabase.js'

// Every read goes through events_with_counts, so crowd_count is always
// counted from check_ins rows and never stored on the event.

export async function createEvent({ name, place, startsAt, endTime = null, isPublic = true, queueEnabled = false }) {
  const { data, error } = await supabase
    .from('events')
    .insert({
      name: name.trim(),
      place: place.trim(),
      starts_at: startsAt,
      end_time: endTime,
      is_public: isPublic,
      queue_enabled: queueEnabled,
    })
    .select('id')
    .single()
  if (error) throw error
  return data.id
}

// The browse list: public events that are still open, busiest first (US-5).
// Private events and ended ones (closed by the host, or past their end time)
// never appear here; private events are reachable only by their link.
export async function listEvents() {
  const { data, error } = await supabase
    .from('events_with_counts')
    .select('*')
    .eq('is_public', true)
    .eq('is_ended', false)
    .order('crowd_count', { ascending: false })
    .order('created_at', { ascending: false })
  if (error) throw error
  return data
}

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

// Finishes an update or delete on one event: filters to this id, asks for
// the id back, and returns true if a row matched, false if no event has
// this id. Throws the Supabase error if the write fails.
async function writeEventById(query, id) {
  const { data, error } = await query.eq('id', id).select('id')
  if (error) throw error
  return data.length > 0
}

// Saves only the given fields on the event row.
// check_ins is never touched, so the crowd count and check-ins carry over.
// Returns false if no event has this id (e.g. deleted while editing).
export async function updateEvent(id, changes) {
  const allowed = {}
  if ('name' in changes) allowed.name = changes.name.trim()
  if ('place' in changes) allowed.place = changes.place.trim()
  if ('startsAt' in changes) allowed.starts_at = changes.startsAt
  if ('endTime' in changes) allowed.end_time = changes.endTime
  if ('isPublic' in changes) allowed.is_public = changes.isPublic
  if ('queueEnabled' in changes) allowed.queue_enabled = changes.queueEnabled
  if (Object.keys(allowed).length === 0) return true

  return writeEventById(supabase.from('events').update(allowed), id)
}

// The host ends the event now (US-3). The database then refuses new
// check-ins and the browse list stops showing it.
export async function closeEvent(id) {
  return writeEventById(supabase.from('events').update({ closed_at: new Date().toISOString() }), id)
}

// Deletes the event row. The database cascade (check_ins.event_id
// on delete cascade) removes all of its check-ins in the same statement.
// Returns false if no event has this id (e.g. already deleted).
export async function deleteEvent(id) {
  return writeEventById(supabase.from('events').delete(), id)
}

// Returns the event, or null if it doesn't exist (or the id can't be one).
export async function getEvent(id) {
  // Postgres rejects non-uuid ids with an error, so treat them as not found.
  if (!UUID_PATTERN.test(id)) return null
  const { data, error } = await supabase
    .from('events_with_counts')
    .select('*')
    .eq('id', id)
    .maybeSingle()
  if (error) throw error
  return data
}

// ---- Check-ins (US-1) ----

// Records one check-in for this device. Returns:
//   'ok'        recorded
//   'duplicate' this device already checked in (unique event_id + device_id)
//   'closed'    the event has ended (the insert policy refused it)
// Throws for anything else.
export async function checkIn(eventId, deviceId) {
  const { error } = await supabase.from('check_ins').insert({ event_id: eventId, device_id: deviceId })
  if (!error) return 'ok'
  if (error.code === '23505') return 'duplicate'
  if (error.code === '42501') return 'closed'
  throw error
}

export async function hasCheckedIn(eventId, deviceId) {
  const { count, error } = await supabase
    .from('check_ins')
    .select('id', { count: 'exact', head: true })
    .eq('event_id', eventId)
    .eq('device_id', deviceId)
  if (error) throw error
  return count > 0
}

// ---- Queue (US-6) ----

// Check-ins made while the queue was on, first come first.
// in_queue and created_at are set by the database, not the browser.
export async function listQueue(eventId) {
  const { data, error } = await supabase
    .from('check_ins')
    .select('id, created_at, device_id')
    .eq('event_id', eventId)
    .eq('in_queue', true)
    .order('created_at', { ascending: true })
    .order('id', { ascending: true })
  if (error) throw error
  return data
}
