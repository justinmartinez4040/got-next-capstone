-- CrowdCall test seed: fake events and check-ins for the proof tests.
-- Needs both migrations (001 and 002) to have run first.
-- Paste into the Supabase SQL Editor and run. Safe to re-run: it resets
-- these five events (and their check-ins) every time.
--
-- The Playwright run also does this same reset on its own before the tests
-- start (tests/global-setup.js), so you only need this file by hand if you
-- want the seed data without running the tests.

delete from public.events where id in (
  '00000000-0000-4000-8000-00000000000a',
  '00000000-0000-4000-8000-00000000000b',
  '00000000-0000-4000-8000-00000000000c',
  '00000000-0000-4000-8000-0000000000ed',
  '00000000-0000-4000-8000-0000000000de'
);  -- cascade removes their old check-ins

-- All five are public, open (not closed, no end time), with the queue off.
insert into public.events (id, name, place, starts_at, is_public, queue_enabled, closed_at, end_time) values
  ('00000000-0000-4000-8000-00000000000a', 'Seed A',         'Archbold Gym',     '2026-11-14 19:30:00-05', true, false, null, null),
  ('00000000-0000-4000-8000-00000000000b', 'Seed B',         'Schine Center',    '2026-11-15 12:00:00-05', true, false, null, null),
  ('00000000-0000-4000-8000-00000000000c', 'Seed C',         'Quad',             '2026-11-16 17:00:00-05', true, false, null, null),
  ('00000000-0000-4000-8000-0000000000ed', 'Seed Edit Me',   'Bird Library',     '2026-11-20 18:00:00-05', true, false, null, null),
  ('00000000-0000-4000-8000-0000000000de', 'Seed Delete Me', 'Hendricks Chapel', '2026-11-21 20:00:00-05', true, false, null, null);

-- Fake check-ins: A=5, B=2, C=9, Edit Me=3, Delete Me=4
-- Each gets its own fake device id, like real check-ins from different phones.
insert into public.check_ins (event_id, device_id)
select '00000000-0000-4000-8000-00000000000a'::uuid, 'seed-a-device-' || n from generate_series(1, 5) n
union all
select '00000000-0000-4000-8000-00000000000b'::uuid, 'seed-b-device-' || n from generate_series(1, 2) n
union all
select '00000000-0000-4000-8000-00000000000c'::uuid, 'seed-c-device-' || n from generate_series(1, 9) n
union all
select '00000000-0000-4000-8000-0000000000ed'::uuid, 'seed-edit-device-' || n from generate_series(1, 3) n
union all
select '00000000-0000-4000-8000-0000000000de'::uuid, 'seed-delete-device-' || n from generate_series(1, 4) n;
