# CrowdCall Test Plan

## What's built

Every v1 feature in the PRD is built: **create (with end time, public/private, and queue settings), share link, view, browse sorted by crowd size, edit, close, delete, check in, live crowd count, and the optional queue.**

Tests are Playwright end-to-end tests in `tests/`. Run them with `npm run test:e2e`. They talk to the real Supabase project with the anon key, the same way the app does.

**Before the first run:** the database needs both migrations (`supabase/migrations/001_…` and `002_…`). Before every run, `tests/global-setup.js` resets the five seed events (the same data as `supabase/test-seed.sql`), so the delete tests can be re-run without re-seeding by hand. If migration 002 is missing, the run stops right away with a message saying so, before it touches any data.

The new tests (`checkin`, `close`, `privacy`, `queue`) were written from the PRD acceptance criteria before the features were built. When run against the old app, 26 of 28 failed. The two that passed covered behavior that already existed: a zero count shows `0`, and a name of only spaces was already rejected.

## Acceptance criteria and the test that covers each

| PRD acceptance criterion | Test (file › test name) | Status |
| --- | --- | --- |
| **US-1:** Tap "Check in", the check-in is recorded and the count goes up by 1 | `checkin.spec.js` › US-1 AC1: tapping "Check in" records my check-in…; AC1: after a reload the page still shows I am checked in; a different device can still check in, so the count reaches 2 | Covered |
| **US-1:** A second check-in from the same device is blocked and the count doesn't change | `checkin.spec.js` › AC2 (negative): a second tap from the same device is blocked…; AC2 (negative): the same device in a second tab is still blocked; AC2 (negative): the database refuses a second check-in from the same device, even without the app | Covered (negative cases) |
| **US-2:** The count updates without a manual refresh | `checkin.spec.js` › US-2 AC1: the event page count updates when someone else checks in, without a refresh; AC1: the browse list count updates on its own too | Covered |
| **US-2:** Zero check-ins shows `0`, not a blank | `checkin.spec.js` › US-2 AC2; `create.spec.js` › Check 3 | Covered |
| **US-3:** Fill in a name and time, submit, the event is created and I get a shareable link | `create.spec.js` › Check 1, Check 2 | Covered |
| **US-3:** A blank name is blocked with a clear message and no event is created | `close.spec.js` › AC (negative): a empty name shows a clear message…; AC (negative): a only spaces name shows a clear message… | Covered (negative cases) |
| **US-3:** Editing name, time, or description shows on the shared link | `update.spec.js` › Check 7 (name), Check 8a (place), Check 8b (time) | Covered (the app has a place field instead of a description) |
| **US-3:** When the host closes an event, it takes no new check-ins and shows as ended | `close.spec.js` › AC: after the host closes it, the event shows as ended and has no check-in button; AC (negative): checking in to a closed event is blocked, in the app and in the database; negative: cancelling the "end event" confirm leaves the event open | Covered |
| **US-3 / PRD §4:** If the host sets an end time, the event auto-closes when it passes | `close.spec.js` › AC: an end time can be set when creating…; AC: once the end time has passed, the event shows as ended and refuses check-ins; AC: an open page flips to ended by itself when the end time passes; negative: an end time before the start time is blocked | Covered |
| **US-3:** Public events appear in browse; private events are reachable only by their link | `privacy.spec.js` › AC: public is the default, and a public event appears in browse; AC: a private event is reachable by its link, by someone on another device; AC (negative): a private event does not appear in browse, even when it is the busiest; AC: switching an event to private in edit hides it from browse… | Covered |
| **US-4:** Anyone with the link sees the event name, time, and crowd count | `create.spec.js` › Check 2; `read.spec.js` › Check 4; `privacy.spec.js` › a private event is reachable by its link… | Covered |
| **US-5:** Browse lists events with name, time, count, highest count first | `browse.spec.js` › US-5 AC1; `read.spec.js` › Check 5 | Covered |
| **US-5:** With no public events, a clear "nothing happening right now" state shows | `browse.spec.js` › US-5 AC2 | Covered (negative case) |
| **US-5:** A closed or past-end-time event is not in browse | `close.spec.js` › US-5 AC3: a closed event no longer appears in browse; US-5 AC3: an event past its end time is not in browse, but one with a future end time is | Covered |
| **US-6:** Queue off (default): a check-in only adds to the count | `queue.spec.js` › AC1: the queue is off by default, and a check-in only adds to the count; AC1 (negative): someone who checked in while the queue was off is not added to the list later | Covered |
| **US-6:** Queue on: a check-in is added to an ordered, timestamped list anyone can see | `queue.spec.js` › AC2: with the queue on, each check-in joins an ordered, timestamped list anyone can see; turning the queue back off hides the list but keeps the count | Covered |

## Extra behavior tested (not a PRD criterion)

| Behavior | Test |
| --- | --- |
| A missing, garbage, or deleted event id shows "Event not found" and does not crash (negative case) | `read.spec.js` › Check 6 (three cases) |
| Editing an event keeps its crowd count and existing check-ins | `update.spec.js` › Check 9, Check 10 |
| Cancelling the delete confirm deletes nothing | `delete.spec.js` › Cancelling the confirm deletes nothing |
| After deleting, the event is gone from the list, its link shows "Event not found", and its check-ins are removed | `delete.spec.js` › Check 11, 12, 13 |

## What I chose not to cover, and why

- **Editing the description:** the app has a place field, not a description, so the edit tests cover name, place, and time.
- **Many people checking in at the exact same moment:** the database's unique constraint and insert policy decide each check-in, so this is mostly Postgres's job. A real load test is out of scope for v1.
- **Realtime vs. polling separately:** the live-count tests prove the number changes without a refresh. They don't check *which* path delivered it (Realtime push or the 3-second poll), because the user can't tell either.
- **Device-id workarounds:** clearing site data or switching browsers gets a new device id, so someone can check in again. The PRD accepts this for v1 (§7), so there's no test claiming it's prevented.
- **Visual styling and browsers other than the Playwright default (Chromium):** the tests check behavior, not looks. Phone (390px) and laptop widths were checked by hand with screenshots.
