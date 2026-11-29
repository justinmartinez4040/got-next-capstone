# CrowdCall

Create an event, watch the crowd build, decide to go. CrowdCall is a live crowd meter for campus events, club meetups, pickup sports, gym classes, and anything else where "will people actually show up?" is the real question.

Built with React, Vite, and Supabase.

## The problem

This started as a tool for a specific problem: pickup basketball players at the school gym couldn't tell if a game was happening before showing up, or who'd actually called next. Real interviews backed that up.

The same problem shows up anywhere a host wants people to come but nobody can tell if it's worth going yet, like a club meetup, a study group, or a community event promoted to people you don't know. You either show up and hope, or skip it and miss out.

**Note:** The wider use case beyond basketball is the direction this product is heading, not something tested with real users yet. The original concept brief (`docs/01-concept-brief.md`) was written for the basketball-only version. The PRD (`docs/02-prd.md`) reflects where the product stands now.

## What it does (v1)

- **Create an event** for anything: a club meetup, a campus event, a pickup run. Give it a name, place, and start time, plus an optional end time.
- **Public or private.** Public events show up in browse. Private events don't, and can only be reached by their link.
- **Share it** with a link. Anyone can open it, no account needed, including people you don't know.
- **Check in** with one tap when you arrive. One check-in per device per event, so a double tap doesn't count twice.
- **Live crowd count.** The number on the event page and in the browse list updates by itself (Supabase Realtime, with a 3-second poll as a backup).
- **Browse** open public events, busiest first, with filters for what's on now, what's coming up, and events with a queue.
- **Close an event.** The host can end it any time, or it ends on its own when the end time passes. Ended events show "Ended", take no more check-ins, and drop out of browse.
- **Optional queue.** Off by default. When the host turns it on, each check-in also lands in a timestamped, first-come list on the event page. Handy for pickup game rotations or sign-up lines (carried over from the pickup basketball "who's next" problem).
- **Edit or delete** an event. Editing keeps the count and check-ins; deleting removes them too.

## Out of scope for v1

- Photos and comments feed during an event
- "Vibe" tags on check-in
- Milestone alerts
- Fake check-in prevention
- Invite-source tracking

Good ideas, deliberately cut so the MVP stays buildable on the class timeline.

## Status

- [x] Concept brief (`docs/01-concept-brief.md`)
- [x] PRD (`docs/02-prd.md`)
- [x] Technical architecture doc and stack decision (`docs/decisions/001-stack.md`: Supabase)
- [x] Database: Supabase migrations for the `events` and `check_ins` tables, plus test seed data (`supabase/`)
- [x] Create an event, with a shareable link
- [x] Event details page and a not-found page
- [x] Browse list, sorted by crowd size
- [x] Edit an event (the count and check-ins stay unchanged)
- [x] Delete an event (its check-ins are deleted too)
- [x] Playwright end-to-end tests for create, read, update, delete, and browse
- [x] Check-in (one per device per event) + live crowd meter (`supabase/migrations/002_…`)
- [x] Close an event, plus auto-close at an optional end time
- [x] Public / private setting
- [x] Optional queue toggle
- [x] Playwright tests for check-in, live count, close, privacy, and queue, written from the PRD before building
- [x] New visual design (works on phone and laptop)
- [ ] Test the biggest unknown: will people actually check in instead of just showing up (or not) unannounced?
- [ ] Pick a website host and deploy

## Run it

These steps are for someone who has never seen this project. Follow them in order.

### 1. Install first

- **Node.js 24** (built and tested on v24.13.1). Check yours with `node -v`. Version 20.6 or newer is needed for the helper scripts.
- **Git**

### 2. Get the code

```bash
git clone https://github.com/justinmartinez4040/got-next-capstone.git
cd got-next-capstone
```

The folder is named `got-next-capstone` because that was the project's first name. The app is CrowdCall.

### 3. Install the packages

```bash
npm install
```

### 4. Add your secrets

The app needs a Supabase project to talk to. Ask the project owner (Justin Martinez) to send you the keys privately. **Never put real keys in the repo.**

Copy the example file, then open `.env` and replace each `YOUR_KEY_HERE`:

```bash
cp .env.example .env
```

| Variable | What it is | Needed for |
| --- | --- | --- |
| `VITE_SUPABASE_URL` | URL of the Supabase project | The app and the tests |
| `VITE_SUPABASE_ANON_KEY` | The Supabase anon (public) key | The app and the tests |
| `WEATHER_KEY` | A WeatherAPI key | Only `npm run check-weather`. The app doesn't use weather yet, so you can skip this. |

The `.env` file is ignored by Git, so your keys won't be committed.

### 5. Set up the database (once)

In the Supabase dashboard, open **SQL Editor** and run these files in order, pasting each whole file and clicking Run:

1. `supabase/migrations/001_events_and_check_ins.sql`
2. `supabase/migrations/002_checkin_close_privacy_queue.sql`
3. `supabase/test-seed.sql` (optional: sample events; the tests also load this data on their own)

### 6. Check the connection (optional but recommended)

```bash
npm run check-connection
```

If this fails, your Supabase URL or key in `.env` is wrong.

### 7. Start the app

```bash
npm run dev
```

Open the address it prints in the terminal. Vite usually uses **http://localhost:5173**.

## Run the tests

The tests use Playwright. The first time only, download its browsers:

```bash
npx playwright install
```

Then run the tests:

```bash
npm run test:e2e
```

The tests use the same `.env` file and need both migrations to have run. Before each run they reset the seed events themselves (`tests/global-setup.js`, same data as `supabase/test-seed.sql`), so you don't have to re-seed by hand.

## Other commands

| Command | What it does |
| --- | --- |
| `npm run build` | Makes a production build in `dist/` |
| `npm run preview` | Serves the production build locally |
| `npm run check-connection` | Checks the app can reach Supabase |
| `npm run check-weather` | Makes one real WeatherAPI call (needs `WEATHER_KEY`) |

## Project layout

- `src/`: the React app (`pages/`, shared `components/`, data and live-update code in `lib/`, one `styles.css`)
- `supabase/`: database migrations and seed data
- `tests/`: Playwright end-to-end tests
- `scripts/`: connection and weather check scripts
- `docs/`: concept brief, PRD, architecture, and decision records

## Author

Justin Martinez, Syracuse University