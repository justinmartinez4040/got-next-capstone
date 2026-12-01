# CrowdCall

Create an event, watch the crowd build, decide to go. CrowdCall is a live crowd meter for campus events, club meetups, pickup sports, gym classes, and anything else where "will people actually show up?" is the real question.

Built with React, Vite, and Supabase.

## The problem

This started as a tool for a specific problem: pickup basketball players at the school gym couldn't tell if a game was happening before showing up, or who'd actually called next. Real interviews backed that up.

The same problem shows up anywhere a host wants people to come but nobody can tell if it's worth going yet, like a club meetup, a study group, or a community event promoted to people you don't know. You either show up and hope, or skip it and miss out.

**Note:** The wider use case beyond basketball is the direction this product is heading, not something tested with real users yet. The original concept brief (`docs/01-concept-brief.md`) was written for the basketball-only version. The PRD (`docs/02-prd.md`) reflects where the product stands now.

## What it does (v1)

- **Create an event** for anything: a club meetup, a campus event, a pickup run, whatever
- **Invite and share** with a link, including people you don't personally know, for wider promotion
- **Check in** so the live crowd count rises as people arrive, giving the next person a reason to come
- **Browse and discover** events and see how busy they're getting before deciding to go
- **Optional queue** that hosts can turn on for events that need turn-taking, like pickup game rotations or sign-up lines (carried over from the pickup basketball "who's next" problem)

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
- [x] Database: Supabase migration for the `events` and `check_ins` tables, plus test seed data (`supabase/`)
- [x] Create an event, with a shareable link
- [x] Event details page and a not-found page
- [x] Browse list, sorted by crowd size
- [x] Edit an event (the count and check-ins stay unchanged)
- [x] Delete an event (its check-ins are deleted too)
- [x] Playwright end-to-end tests for create, read, update, delete, and browse
- [ ] Test the biggest unknown: will people actually check in instead of just showing up (or not) unannounced?
- [ ] Check-in + live crowd meter
- [ ] Optional queue toggle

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

### 5. Check the connection (optional but recommended)

```bash
npm run check-connection
```

If this fails, your Supabase URL or key in `.env` is wrong.

### 6. Start the app

```bash
npm run dev
```

Open the address it prints in the terminal. Vite usually uses **http://localhost:5173**.

## Run the tests

The tests use Playwright. The first time only, download its browsers:

```bash
npx playwright install
```

**Before every test run, load the test seed data.** Open your Supabase project, go to **SQL Editor**, paste in the contents of `supabase/test-seed.sql`, and run it. The delete tests remove the "Seed Delete Me" event, so you need to run the seed again each time. If you skip this, the first delete test fails with `Seed Delete Me missing: re-run supabase/test-seed.sql`, and the other delete tests are skipped.

Then run the tests:

```bash
npm run test:e2e
```

The tests use the same `.env` file as the app.

## Other commands

| Command | What it does |
| --- | --- |
| `npm run build` | Makes a production build in `dist/` |
| `npm run preview` | Serves the production build locally |
| `npm run check-connection` | Checks the app can reach Supabase |
| `npm run check-weather` | Makes one real WeatherAPI call (needs `WEATHER_KEY`) |

## Project layout

- `src/`: the React app
- `supabase/`: database migration and seed data
- `tests/`: Playwright end-to-end tests
- `scripts/`: connection and weather check scripts
- `docs/`: concept brief, PRD, architecture, and decision records

## Author

Justin Martinez, Syracuse University
