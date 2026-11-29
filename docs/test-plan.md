# CrowdCall Test Plan (CP-M4)

## MVP slice

The MVP slice that runs today: **create an event with a shareable link, view an event, browse events sorted by crowd size, edit an event, delete an event.**

Check-in, the live crowd meter, close event, public/private, and the queue are not built yet (see "What I chose not to cover").

Tests are Playwright end-to-end tests in `tests/`. Run them with `npm run test:e2e`. They use the Supabase test seed data in `supabase/test-seed.sql`.

## Acceptance criteria and the test that covers each

| PRD acceptance criterion | Test (file › test name) | Status |
| --- | --- | --- |
| US-3: Fill in a name and time, submit, event is created and I get a shareable link | `create.spec.js` › Check 1 (a created event shows up in the list), Check 2 (the shareable link opens that exact event) | Covered |
| US-3: Blank name is blocked, no event is created | None | Works in the app (checked by hand), no automated test |
| US-3: Editing name, time, or description shows on the shared link | `update.spec.js` › Check 7 (edited name), Check 8a (edited place), Check 8b (edited time) | Covered (description not tested) |
| US-3: Manually close an event | None | Not built |
| US-3: Public or private setting | None | Not built |
| US-4: Anyone with the link sees the event name, time, and crowd count | `create.spec.js` › Check 2; `read.spec.js` › Check 4 (page shows right name, place, time, crowd count) | Covered |
| US-2: An event with zero check-ins shows a count of 0 | `create.spec.js` › Check 3 (a new event starts with a count of 0) | Covered |
| US-2: Count updates live without refresh | None | Not built (needs check-in) |
| US-5: Browse lists events with name, time, count, highest count first | `browse.spec.js` › US-5 AC1; `read.spec.js` › Check 5 (browse lists events by crowd size 9, 5, 2) | Covered |
| US-5: With no events, a clear empty state shows | `browse.spec.js` › US-5 AC2 | Covered (negative case) |
| US-5: Closed or ended events do not appear in browse | None | Not built (needs close) |
| US-1: Check in raises the count by 1; second check-in from the same device is blocked | None | Not built |
| US-6: Queue mode off/on, ordered timestamped list | None | Not built (stretch goal) |

## Extra behavior tested (not a PRD criterion, but in the MVP slice)

| Behavior | Test |
| --- | --- |
| Missing, garbage, or deleted event id shows "Event not found" and does not crash (negative case) | `read.spec.js` › Check 6 (three cases) |
| Editing an event keeps its crowd count and existing check-ins | `update.spec.js` › Check 9, Check 10 |
| Cancelling the delete confirm deletes nothing | `delete.spec.js` › Cancelling the confirm deletes nothing |
| After deleting, the event is gone from the list | `delete.spec.js` › Check 11 |
| After deleting, the event link shows "Event not found" | `delete.spec.js` › Check 12 |
| After deleting, its check-in rows are removed too | `delete.spec.js` › Check 13 |

## What I chose not to cover, and why

- **Check-in, live crowd meter, one-check-in-per-device (US-1, US-2 live updates):** not built yet, so there is nothing to test. This is the core of the product and the next thing to build. Tests will be written from the PRD criteria when it is.
- **Close event and auto-close at end time (US-3):** not built. Browse hiding closed events (US-5) depends on it.
- **Public/private setting (US-3):** not built.
- **Queue mode (US-6):** not built. It is marked as a stretch goal in the PRD.
- **Blank-name blocking:** the app blocks it, but there is no automated test yet. I chose to spend the time getting the full suite passing and running from a clean clone first.
- **Editing the description:** the edit tests cover name, place, and time only.
- **Real-time behavior and many people checking in at once:** out of reach for this MVP slice, because check-in is not built.
- **Visual styling and browsers other than the Playwright default:** the tests check behavior, not how it looks.
