import { createClient } from '@supabase/supabase-js'

// Resets the five seed events before every run, the same way
// supabase/test-seed.sql does. Without this, the delete tests use up
// "Seed Delete Me" and the suite only passes once per manual re-seed.
// Uses the same public anon key as the app (never printed).

const SEED_EVENTS = [
  { id: '00000000-0000-4000-8000-00000000000a', name: 'Seed A', place: 'Archbold Gym', starts_at: '2026-11-14T19:30:00-05:00', checkIns: 5, tag: 'a' },
  { id: '00000000-0000-4000-8000-00000000000b', name: 'Seed B', place: 'Schine Center', starts_at: '2026-11-15T12:00:00-05:00', checkIns: 2, tag: 'b' },
  { id: '00000000-0000-4000-8000-00000000000c', name: 'Seed C', place: 'Quad', starts_at: '2026-11-16T17:00:00-05:00', checkIns: 9, tag: 'c' },
  { id: '00000000-0000-4000-8000-0000000000ed', name: 'Seed Edit Me', place: 'Bird Library', starts_at: '2026-11-20T18:00:00-05:00', checkIns: 3, tag: 'edit' },
  { id: '00000000-0000-4000-8000-0000000000de', name: 'Seed Delete Me', place: 'Hendricks Chapel', starts_at: '2026-11-21T20:00:00-05:00', checkIns: 4, tag: 'delete' },
]

// "permission denied for table …" means the role has no GRANT on the table,
// i.e. migration 003 is missing, not 002. Matched on the message because an
// RLS refusal ("new row violates row-level security policy") shares code 42501.
function isPermissionError(error) {
  return /permission denied/i.test(error.message ?? '')
}

function migrationHint(error) {
  return isPermissionError(error)
    ? 'The anon key has no access to the tables. Run supabase/migrations/003_anon_table_grants.sql in the Supabase SQL Editor, then try again.'
    : 'Has supabase/migrations/002 been run?'
}

export default async function globalSetup() {
  const db = createClient(process.env.VITE_SUPABASE_URL, process.env.VITE_SUPABASE_ANON_KEY)
  const ids = SEED_EVENTS.map((e) => e.id)

  // Check the schema and grants first, so nothing is deleted if migration
  // 002 or 003 is missing.
  const probes = [
    db.from('events').select('closed_at, end_time, is_public, queue_enabled').limit(1),
    db.from('check_ins').select('device_id, in_queue').limit(1),
    db.from('events_with_counts').select('is_ended').limit(1),
  ]
  for (const { error } of await Promise.all(probes)) {
    if (error && isPermissionError(error)) {
      throw new Error(`The database is missing migration 003 (${error.message}). ${migrationHint(error)}`)
    }
    if (error) {
      throw new Error(
        `The database is missing migration 002 (${error.message}). ` +
        'Run supabase/migrations/002_checkin_close_privacy_queue.sql in the Supabase SQL Editor, then try again.',
      )
    }
  }

  const del = await db.from('events').delete().in('id', ids)
  if (del.error) throw new Error(`Seed reset failed (delete): ${del.error.message}. ${migrationHint(del.error)}`)

  const events = SEED_EVENTS.map(({ id, name, place, starts_at }) => ({
    id, name, place, starts_at, is_public: true, queue_enabled: false, closed_at: null, end_time: null,
  }))
  const ins = await db.from('events').insert(events)
  if (ins.error) {
    throw new Error(`Seed reset failed (events): ${ins.error.message}. ${migrationHint(ins.error)}`)
  }

  const checkIns = SEED_EVENTS.flatMap((e) =>
    Array.from({ length: e.checkIns }, (_, i) => ({ event_id: e.id, device_id: `seed-${e.tag}-device-${i + 1}` })),
  )
  const ci = await db.from('check_ins').insert(checkIns)
  if (ci.error) {
    throw new Error(`Seed reset failed (check-ins): ${ci.error.message}. ${migrationHint(ci.error)}`)
  }
}
