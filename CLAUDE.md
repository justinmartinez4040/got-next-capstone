# CLAUDE.md

## What this is

CrowdCall is a web app for live event check-ins. A host creates an event and shares the link. Guests check in with one tap and no login, and everyone sees the crowd count rise live. Public events show up in a browse list sorted by crowd size. Hosts can also turn on a timestamped queue (off by default).

It started as "Got Next," a pickup basketball queue, which is why the repo is named `got-next-capstone`. See `docs/backlog.md` for how the requirements changed. It is a Syracuse University capstone project.

Read these first: `docs/02-prd.md` (requirements), `docs/03-architecture.md`, `docs/decisions/001-stack.md`, `docs/test-plan.md`, `docs/backlog.md`.

## Stack

- React 19 + React Router 7, built with Vite 8 (`@vitejs/plugin-react`)
- Supabase: Postgres, Realtime, and `@supabase/supabase-js` with the anon key. **Supabase Auth is planned in the docs but not used yet.** There is no host login.
- Playwright for end-to-end tests (Chromium, run against the real Supabase project)
- Plain JavaScript (`.js`/`.jsx`), no TypeScript, ES modules. One stylesheet: `src/styles.css`.
- Node 24 (README). Scripts use `node --env-file`, which needs Node 20.6 or newer.

## Commands

```bash
npm install
npm run dev               # Vite dev server, usually http://localhost:5173
npm run test:e2e          # Playwright; starts the dev server itself if it isn't running
npm run check-connection  # checks .env values and that the migrations ran
npm run build             # production build to dist/
```

## Layout

- `src/pages/`: one component per route (`/`, `/new`, `/e/:id`, `/e/:id/edit`, not found). Routes are in `src/App.jsx`.
- `src/components/`: shared UI (`EventFields`, `States`, `TopBar`, …)
- `src/lib/`: all data access and helpers. `events.js` (every Supabase call), `live.js` (Realtime + polling hook), `device.js` (device id), `supabase.js` (client), `format.js`, `storage.js`
- `supabase/migrations/`: numbered SQL files (`001_…`, `002_…`), run by hand in the Supabase SQL Editor in order
- `supabase/test-seed.sql`: five fixed seed events with fixed UUIDs
- `tests/`: one `*.spec.js` per feature, plus `helpers.js` and `global-setup.js`
- `scripts/`: Node check scripts
- `docs/`: concept brief, PRD, architecture, decisions, test plan, backlog

## Running the tests

1. Both migrations must be applied to the Supabase project in `.env`.
2. **No manual seed step.** At the start of every run, `tests/global-setup.js` resets the five seed events and their check-ins (the same data as `supabase/test-seed.sql`). It stops before changing any data if migration 002 is missing. Run `supabase/test-seed.sql` by hand only if you want the sample data without running the tests.
3. `npm run test:e2e`. Tests run one at a time (`workers: 1`) because they share one database. Timezone is fixed to `America/New_York`.

## Code conventions (as seen in the code)

- **Components never call Supabase directly.** Every query goes through `src/lib/events.js`.
- **Never store the crowd count.** Reads go through the `events_with_counts` view, which counts `check_ins` rows each time.
- **The database enforces the rules, not the browser.** Examples: one check-in per device (unique constraint), no check-ins to ended events (RLS insert policy), queue order and timestamps (a trigger), `is_ended` (computed in the view). If you add a rule, put it in a migration too.
- Schema changes go in a **new numbered migration**. Never edit an applied one. Migrations start with a comment saying what to run before them.
- Lib functions return simple values (`'ok' | 'duplicate' | 'closed'`, `true`/`false`, `null` for not found) and throw on unexpected errors.
- Comments explain *why* and cite the requirement (`// US-1`, `// PRD §7`).
- Tests are named after PRD acceptance criteria (`US-1 AC2 (negative): …`) and include negative cases. They find elements by label/role or `data-testid`. **Keep existing `data-testid`s** when restyling.
- No secrets are printed by scripts or tests. `.env` values are read, never logged.

## Workflow (as seen in git history)

For a feature, follow the order used in `a0b5041` → `bb1cacc` → `f97c01c`:

1. **Write failing tests first**, from the PRD acceptance criteria. Commit them and record how many fail and why any pass.
2. **Then the migration**, plus seed/global-setup updates.
3. **Then build the feature** until the tests pass.
4. Update `docs/test-plan.md` and the README status to match.

Feature work happens on a branch (`checkin`, `add-readme`) and is merged to `main`. Commit messages are short and imperative, with a body that cites the US-numbers.

## Rules

- **Never commit `.env`** or any real keys. `.gitignore` covers `.env` and `.env.*`. Only `.env.example`, with placeholders, belongs in git. Variables prefixed `VITE_` are bundled into the browser, so never give a secret that prefix.
- **Check Supabase and Vite claims against the official docs** (supabase.com/docs, vite.dev) before relying on them or writing them into docs. That includes dashboard paths, key names, RLS/Realtime behavior, and free-plan limits. Do not go from memory.
- **Prefer documenting an honest gap over padding.** If something isn't built, isn't tested, or wasn't validated, say so plainly (the PRD and test plan already do this). Do not mark things Done that aren't. Do not invent reasons or history.
- Keep `docs/backlog.md` in sync when a requirement or its status changes.
