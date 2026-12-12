# CrowdCall Backlog

Status checked against the code on `main` at `92f5cfb` (2026-12-11).

**How priority was assigned:** the PRD does not use Must/Should/Could labels. Here, **Must** means the story is in the PRD's "MVP feature set" (§4). **Could** means the PRD calls it a "stretch goal" (US-6). No story in the PRD supports a **Should** label, so none is used.

**Status values:** **Done** means the code does it today and a test in `tests/` covers it (see `docs/test-plan.md`). **Not built** means the PRD asks for it and the code does not do it. **Cut** means the PRD lists it as out of scope for v1 (§6).

## User stories (PRD §5)

| ID | Story | Priority | Status | Notes from the code |
|---|---|---|---|---|
| US-1 | Check in to an event (one per device) | Must | Done | Device id in localStorage (`src/lib/device.js`). The unique constraint `check_ins_one_per_device` in migration 002 is what actually enforces it. |
| US-2 | See the live crowd count | Must | Done | Supabase Realtime plus a 3-second poll as a fallback (`src/lib/live.js`). |
| US-3 | Create and manage an event (create, blank-name block, edit, close, public/private) | Must | Done, with two gaps | **Gap 1:** the PRD says "description". The app has a required **place** field and no description (migration 001, `src/components/EventFields.jsx`). **Gap 2:** there is no host login, so anyone with an event's link can edit, close, or delete it. The RLS policies in migration 001 are open to the anon key and marked `LOGIN WISH`. |
| US-4 | Share an event with a link that works for anyone | Must | Done | Route `/e/:id`, no account needed. |
| US-5 | Browse open public events, busiest first, with an empty state | Must | Done | `listEvents()` filters out private and ended events and sorts by `crowd_count` (highest first). |
| US-6 | Optional ordered check-in (queue), off by default | Could (stretch) | Done | `queue_enabled` on events. A trigger sets `in_queue` and `created_at` on each check-in (migration 002). |

## Other PRD requirements (not written as user stories)

| Requirement | Source | Priority | Status | Notes |
|---|---|---|---|---|
| Hosts have a lightweight account to create and manage events | PRD §4 "Accounts & identity"; architecture doc (Supabase Auth) | Must | Not built | The app has no Supabase Auth code. Migration 001 says: "There is no login yet… Replace them with host-only rules once login exists." |
| An event auto-closes when its end time passes | PRD §4 "Event lifecycle" | Must | Done | `is_ended` is computed in the `events_with_counts` view, so no scheduled job is needed. |
| Website host for a public address | Architecture doc, "Open questions" | n/a | Not built | Still listed as an open question. No hosting config in the repo. |
| Photos or comments during an event | PRD §6 | n/a | Cut | |
| "Vibe" tags on check-in | PRD §6 | n/a | Cut | |
| Milestone notifications | PRD §6 | n/a | Cut | |
| Location- or code-based fraud prevention | PRD §6 | n/a | Cut | |
| Invite-source tracking | PRD §6 | n/a | Cut | |
| "Mark as up now" in queue mode | PRD §6 | n/a | Cut | |
| Location/distance sorting in browse | PRD §4 | n/a | Cut | The PRD calls it "a wording slip in an earlier draft, not a committed feature." |

## Built but not in the PRD

| Feature | Commit | Notes |
|---|---|---|
| Delete an event (with a confirm box; its check-ins are removed by cascade) | `2fe0b92` | Covered by `tests/delete.spec.js`. The PRD has no delete requirement. |
| `npm run check-weather` script (one WeatherAPI call) | `3619044` | No requirement in the PRD or architecture doc refers to it. |

## Change history

Entries are in date order. "Reason" quotes a commit message or a doc in the repo. A reason ending in "(reason added Dec 11)" was written by the author after the fact, because no commit message or doc recorded it. Where there is no reason at all, the entry says **reason not recorded**.

### 1. Crowd meter added next to the next-up queue — `1d8da21` (2026-09-10)
The concept brief changed from "A shared next-up queue for pickup basketball" to "a next-up queue plus a live crowd meter."
**Reason:** the commit message says only "Add crowd meter to concept brief." The brief's new job statement gives the user need: "so I know right away if it's worth going or if I should just practice on my own."

### 2. Pivot: Got Next (pickup basketball) to CrowdCall (general events) — `0173dab` (2026-09-27), then `59b66cc` (2026-09-27)
The README was renamed to CrowdCall and widened to "pregames, parties, gym pickup, and anything else." The PRD, added in the next commit, defines CrowdCall as a general event check-in and live crowd count tool.
**Reason:** neither commit message says why ("Updated README", "Add PRD for CrowdCall (CP-M2)"). The README and PRD §1 say "The same problem shows up anywhere a host wants people to come but nobody can tell if it's worth going yet." PRD §1 and §3 also say the wider version is "this PRD's own extrapolation," untested with users.

### 3. Queue goes from core feature to optional toggle, off by default — `59b66cc` (2026-09-27)
In the concept brief the queue was the core of the product. In the PRD it is an "Optional queue toggle… Off by default," and US-6 is labeled "stretch goal."
**Reason (PRD §7):** "it was built for basketball's specific 'who's next' dispute. It may not generalize well to a bar or party, which is exactly why it's host-toggled and off by default rather than a core, always-on feature."

### 4. Event lifecycle added: edit, manual close, optional end time — `59b66cc` (2026-09-27)
This first appears in the PRD's first version (§4 "Event lifecycle", US-3). The concept brief had no events at all.
**Reason (US-3):** "so that I can keep the event page accurate." Built in `39a304a` (edit) and `f97c01c` (close and end time).

### 5. One check-in per device per event — `59b66cc` (2026-09-27)
The PRD makes this the v1 fraud rule. The README in `0173dab` listed "Fake check-in prevention" as out of scope. `4d4c3e0` (2026-12-11) reworded that to "Strong fake check-in prevention (v1 only blocks a second check-in from the same device)."
**Reason (PRD §4):** "Not bulletproof, but stops accidental double-taps and casual abuse." PRD §7 accepts that it is easy to get around for v1.

### 6. Browse is sorted by crowd size, not location — `59b66cc` (2026-09-27)
**Reason (PRD §4):** "No location/distance sorting in v1 — that was a wording slip in an earlier draft, not a committed feature." That earlier draft is not in git history.

### 7. Target examples change from pregames/parties/bars to campus events/club meetups — `eaf2845` (2026-10-06)
The README's examples changed to "campus events, club meetups, pickup sports, gym classes" and "a club meetup, a study group, or a community event." The PRD still says "a pregame, a party, a bar night."
**Reason:** I switched to campus events because they're broader and more professional than bars and parties. (reason added Dec 11)

### 8. PRD's deferred technical decisions settled: web app, Supabase, Realtime push — `9f6ddcc`, `30213d9` (2026-10-13)
PRD §4 left these to CP-M3. The architecture doc chose a web app ("so guests only need a link and no install"), Supabase, and push through Supabase Realtime. The website host is still undecided.
**Reason (`docs/decisions/001-stack.md`):** Firebase bills live updates per read (50,000 reads a day on the free plan). Supabase's free limit is 200 concurrent watchers. Supabase is standard Postgres, so it is easier to leave later.

### 9. Public/private setting added — `30213d9` (2026-10-13)
The PRD gained "a public or private setting," and US-3 gained a public/private acceptance criterion.
**Reason:** I added it so club and private meetups can stay off the public list. (reason added Dec 11)

### 10. "Description" replaced by a required "place" field — `5d7cd95` (2026-10-26)
Migration 001 has `place text not null` and no description column. `docs/test-plan.md` notes "the app has a place field instead of a description." The PRD was not updated.
**Reason:** People need to know where to go, so I made place required and decided a description could wait. (reason added Dec 11)

### 11. First build ships without host login — `5d7cd95` (2026-10-26)
Migration 001 is headed "(MVP, no login)." Its RLS policies let anyone with the anon key create, edit, and delete events, with `LOGIN WISH` comments. Nothing in later history adds login.
**Reason:** I shipped without login because it wasn't needed to test the core idea. (reason added Dec 11)

### 12. Delete an event added (not in the PRD) — `2fe0b92` (2026-10-26)
**Reason:** I added delete so hosts can fully remove their event. (reason added Dec 11)

### 13. Live count uses Realtime plus a 3-second poll — `f97c01c` (2026-11-29)
The architecture doc said push through Realtime. The build adds polling as a fallback.
**Reason (`src/lib/live.js`):** "a 3-second poll covers the case where Realtime is off or blocked."

### 14. Migration 003: table grants for the anon key — `92f5cfb` (2026-12-11)
Migrations 001 and 002 only set row rules (RLS). They never granted the anon key permission on the `events` and `check_ins` tables. On a fresh Supabase project with default settings, the app's actions failed. Migration 003 adds those grants.
**Reason:** I found it on Dec 11 by following the README on a brand-new Supabase project. `npm run test:e2e` failed with "permission denied for table events". After adding 003, all 48 tests passed on that fresh project. (reason added Dec 11)
