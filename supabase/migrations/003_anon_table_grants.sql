-- CrowdCall: table privileges for the anon key.
-- Run AFTER 002_checkin_close_privacy_queue.sql. Paste this whole file into the
-- Supabase SQL Editor and run it. Safe to run more than once.
--
-- Why: 001/002 only add RLS policies. Postgres checks table privileges before
-- RLS, so on a project that does not grant API access to new tables
-- automatically, anon gets "permission denied for table events".
-- events_with_counts is security_invoker, so reading it also needs SELECT on
-- the two tables below. RLS policies still decide which rows each grant allows.

-- events: browse/read (US-5), create, edit, close (US-3), delete.
grant select, insert, update, delete on public.events to anon;

-- check_ins: count, "already checked in", queue (US-6), check in (US-1).
-- No update/delete: check-ins are never changed or removed by the app.
-- Deleting an event removes its check-ins through the FK cascade, which
-- does not need a DELETE grant here.
grant select, insert on public.check_ins to anon;

-- Already granted in 001/002; repeated so this file alone restores API access.
grant select on public.events_with_counts to anon;
