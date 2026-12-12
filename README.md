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
- Strong fake check-in prevention (v1 only blocks a second check-in from the same device)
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
- [x] Check-in with a live crowd count (one check-in per device)
- [x] Playwright end-to-end tests for create, read, update, delete, and browse
- [ ] Test the biggest unknown: will people actually check in instead of just showing up (or not) unannounced?
- [x] Optional queue toggle

## Run it

These steps are for someone who has never seen this project. Follow them in order.

### 1. Install first

- **Node.js 24** (built and tested on v24.13.1). Check yours with `node -v`. Version 20.6 or newer is needed for the helper scripts.
- **Git**
- **A free Supabase account** at supabase.com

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

### 4. Set up the database

1. Make a free account at supabase.com and click **New project**. Wait until it finishes setting up.
2. Open **SQL Editor** and click **New query**. Run each file in `supabase/migrations/` in this order, pasting in its contents and clicking **Run** each time:
   1. `001_events_and_check_ins.sql`
   2. `002_checkin_close_privacy_queue.sql`
   3. `003_anon_table_grants.sql`: gives the app's public key access to the tables. Without it, a new project answers every request with "permission denied for table events". It is safe to run more than once.
3. 3. Copy two values for the next step:
   - **Project URL**: open **Integrations → Data API** and copy the API URL, then delete `/rest/v1/` from the end. It should look like `https://abcdefghij.supabase.co`.
   - **API key**: open **Project Settings → API Keys** and copy the **publishable** key (starts with `sb_publishable_`). If you see an **anon public** key instead, use that.

### 5. Add your secrets

Copy the example file, then open `.env` and fill in the values from step 4:

```bash
cp .env.example .env
```

| Variable | What it is | Needed for |
| --- | --- | --- |
| `VITE_SUPABASE_URL` | Project URL from step 4 | The app and the tests |
| `VITE_SUPABASE_ANON_KEY` | The anon public key from step 4 | The app and the tests |
| `WEATHER_KEY` | A WeatherAPI key | Only `npm run check-weather`. You can skip this. |

The `.env` file is ignored by Git, so your keys won't be committed.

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

### 8. Try it

No account or login is needed.

1. For sample data, open the Supabase **SQL Editor**, paste in the contents of `supabase/test-seed.sql`, and run it. This adds events like Seed A, Seed B, and Seed C with crowd counts.
2. In the app, click **Browse**. Open an event and tap the check-in circle. The count goes up by one. Tapping again on the same device doesn't add a second check-in.
3. Open the same event in a second browser tab. Check in on one tab and the count on the other tab updates without a refresh.
4. Click **New Event** to make your own, then copy its link to share it.

## Run the tests

The tests use Playwright. The first time only, download its browsers:

```bash
npx playwright install
```

**You don't need to load the seed data by hand.** At the start of every run, `tests/global-setup.js` resets the five seed events and their check-ins, using the same data as `supabase/test-seed.sql`. That's why the delete tests can run again even though they remove the "Seed Delete Me" event. Your database does need all three migrations from step 4. If migration 002 or 003 is missing, the run stops before it changes any data and tells you which file to run.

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
- `supabase/`: database migrations and seed data
- `tests/`: Playwright end-to-end tests
- `scripts/`: connection and weather check scripts
- `docs/`: concept brief, PRD, architecture, and decision records

## Author

Justin Martinez, Syracuse University
