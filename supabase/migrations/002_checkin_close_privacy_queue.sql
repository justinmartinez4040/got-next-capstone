-- CrowdCall: check-in, close / end time, public / private, and queue.
-- Run AFTER 001_events_and_check_ins.sql. Paste this whole file into the
-- Supabase SQL Editor and run it once.

-- ---------------------------------------------------------------------------
-- events: new settings
-- ---------------------------------------------------------------------------
alter table public.events
  add column closed_at     timestamptz,                    -- set when the host ends the event
  add column end_time      timestamptz,                    -- optional; the event auto-ends once this passes
  add column is_public     boolean not null default true,  -- false = link only, hidden from browse
  add column queue_enabled boolean not null default false; -- US-6, off by default

alter table public.events
  add constraint events_end_after_start check (end_time is null or end_time > starts_at);

-- ---------------------------------------------------------------------------
-- check_ins: one per device per event, and a queue flag
-- ---------------------------------------------------------------------------
-- device_id is a random id the browser keeps in localStorage. It stays
-- nullable so check-ins made before this migration remain valid.
alter table public.check_ins
  add column device_id text check (device_id is null or length(device_id) between 8 and 100),
  add column in_queue  boolean not null default false;

-- The real guard for "one check-in per device per event" (US-1 AC2).
-- NULL device ids don't collide with each other, so old rows are fine.
alter table public.check_ins
  add constraint check_ins_one_per_device unique (event_id, device_id);

-- On every new check-in the database (not the browser) decides:
--   * in_queue: true only if the event's queue was ON at that moment (US-6)
--   * created_at: always now(), so nobody can jump the queue with a fake time
create function public.check_ins_before_insert()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  new.created_at := now();
  select coalesce(e.queue_enabled, false) into new.in_queue
  from public.events e
  where e.id = new.event_id;
  new.in_queue := coalesce(new.in_queue, false);
  return new;
end;
$$;

create trigger check_ins_before_insert
  before insert on public.check_ins
  for each row execute function public.check_ins_before_insert();

-- ---------------------------------------------------------------------------
-- Row Level Security for check-ins
-- ---------------------------------------------------------------------------
-- Attendees check in with no login, so the anon key may insert, but only:
--   * with a device id, and
--   * into an event that is not closed and not past its end time.
-- Still no update/delete policies: the app can't change or remove check-ins.
-- (Deleting an event still removes its check-ins through the cascade.)
create policy "anyone can check in to an open event"
  on public.check_ins for insert to anon
  with check (
    device_id is not null
    and exists (
      select 1 from public.events e
      where e.id = event_id
        and e.closed_at is null
        and (e.end_time is null or e.end_time > now())
    )
  );

-- ---------------------------------------------------------------------------
-- events_with_counts: add the new columns and a computed is_ended
-- ---------------------------------------------------------------------------
-- A view can't gain columns in the middle, so drop and recreate it.
drop view public.events_with_counts;

create view public.events_with_counts
with (security_invoker = true) as
select
  e.id,
  e.name,
  e.place,
  e.starts_at,
  e.created_at,
  e.end_time,
  e.closed_at,
  e.is_public,
  e.queue_enabled,
  -- Ended = closed by the host, or past its end time. Worked out on every
  -- read, so "auto-close" needs no scheduled job.
  (e.closed_at is not null or (e.end_time is not null and e.end_time <= now())) as is_ended,
  count(c.id)::int as crowd_count
from public.events e
left join public.check_ins c on c.event_id = e.id
group by e.id;

grant select on public.events_with_counts to anon;

-- ---------------------------------------------------------------------------
-- Realtime (US-2): push new check-ins and event changes to open pages.
-- The app also polls every 3 seconds, so it still works if this is skipped.
-- ---------------------------------------------------------------------------
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    if not exists (select 1 from pg_publication_tables
                   where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'check_ins') then
      alter publication supabase_realtime add table public.check_ins;
    end if;
    if not exists (select 1 from pg_publication_tables
                   where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'events') then
      alter publication supabase_realtime add table public.events;
    end if;
  end if;
end;
$$;
