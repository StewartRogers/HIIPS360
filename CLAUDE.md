# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

HIIPS360 is a BCIT student prototype (Fall 2026) for WorkSafeBC: a mobile-first officer tool that digitizes the Hazard Identification Inspection Protocol Sheets (HIIPS). The flow it supports is job site → protocol sheet (picked by search, AI text or site photo) → hazards → controls (in hierarchy-of-controls order) → governing regulation → per-hazard photos or "not applicable" → summary. See `README.md` for the full product rationale. The current sprint's tasks are on the Trello board `COMP4800-GROUP9-SETM` (Sprint 4 as of Nov 2026). `PRD_AND_SPRINT.md`, where a developer has it, is a local PRD digest that isn't in the repo.

Product rules from the README that should shape the code:
- **Suggestion, not decision.** Everything the tool proposes (matched sheet, hazards) must be confirmable, editable or dismissible by the officer.
- **Reachable without the photo.** Sheets must also be reachable by browsing, since photo matching can fail.
- **Offline first is deferred.** The team has decided device-first storage and sync are not a priority. Persistence goes to the database (Turso / SQLite) through the API (`server/models/` + `requireAuth` routes). Don't add Dexie or sync logic unless the sprint asks for it. What stays on the device: the cached session and the PWA shell. Saving needs a connection. A failed save shows a message under the header; comments and visit notes stay on screen and are retried every 15 seconds, held in memory only.
- **Says what it is.** The UI should state plainly that this is a prototype.

## Commands

```bash
npm install
npm run dev:all   # API + Vite together (what you normally want)
npm run dev:phone # same, but Vite listens on the LAN so a phone can open it
npm run dev       # Vite dev server only; proxies /api to localhost:3001
npm run dev:api   # API only, restarts on change (node --watch, reads .env)
npm run api       # API only, no watch
npm run build     # production build to dist/
npm run preview   # serve the built app (also proxies /api)
npm start         # production server: no .env loading; with NODE_ENV=production one Node process serves the API and dist/
npm run lint      # ESLint (flat config in eslint.config.js)
npm test          # node:test suites in tests/*.test.js (Gemini, fetch and DB mocked; no API, DB or key needed)
npm run test:db   # tests/db/ against a real database: a throwaway SQLite file in a temp folder (nothing to set up)
npm run db:setup  # creates missing tables + indexes and prints row counts; the API also does this on every start
npm run test:ai-live  # real Gemini check through the running API; spends quota

# One test file:
node --test --experimental-test-module-mocks tests/sheet-content.test.js

# One DB test:
node --test --test-name-pattern="DB-20b" tests/db/jobs-api.test.js
```

Tests use Node's built-in `node:test` (Node 24, pinned by `.nvmrc` and `engines`). Write a known bug as a `{ todo }` test so it shows without failing the run (none are open right now).

### Database setup

Nothing to install. `cp .env.example .env` and set `SESSION_SECRET`; the file explains how. With `TURSO_DATABASE_URL` unset, the API uses the SQLite file `hiips360.db` in the project folder (git-ignored); with it set (plus `TURSO_AUTH_TOKEN`), a hosted Turso database. Both run libSQL, so the code and SQL are the same. Delete `hiips360.db` to start fresh.

The API creates any missing tables and indexes itself when it starts (`openDb` → `applySchema` in `server/db/`), so a pull that adds them needs only a restart. Every statement is `CREATE ... IF NOT EXISTS`: changing an existing table's columns needs a migration written by hand (there are none yet). `npm run db:setup` does the same by hand and prints row counts. With `NODE_ENV=production` the API refuses to start without `TURSO_DATABASE_URL`, so a deploy can't quietly use an empty local file.

Hazard and sheet suggestions need `GEMINI_API_KEY` (each developer uses their own). Without a key the API still starts, and only `/api/ai/*` fails.

### CI and deploying

GitHub Actions (`.github/workflows/ci.yml`) runs `lint`, `build`, `test` and `test:db` (SQLite file, no service needed) on Linux for every push to `main` and every PR. It is the only Linux check before deploying, so it's where case-sensitive import mistakes show up.

It deploys to **Vercel** or **Railway** from the same code, with Turso as the database (README, "Deploying").
- **Vercel** (`vercel.json`): Vite builds `dist/`, which Vercel's CDN serves. `/api/*` is rewritten to the one function `api/index.js`, which opens the database once per running copy and hands requests to `createApp()`. Every other path is rewritten to `index.html`. `api/index.js` sets `NODE_ENV=production` itself; don't set it in Vercel's dashboard, where it also makes the install skip devDependencies and the build fails. `includeFiles: src/data/sheets/**` is there because `server/services/sheetCatalog.js` reads the sheet JSON from disk at runtime. Requests are capped at 4.5 MB, so the app shrinks photos and uploads them one per request; keep it that way.
- **Railway** (`railway.json`): build `npm run build`, pre-deploy `node scripts/db-setup.mjs`, start `npm start` (`server/index.js`), health check `/api/health` (`{"ok":true,"db":"connected"}`). `NODE_ENV=production` is required: without it `server/app.js` doesn't serve `dist/` or fall back to `index.html`, the cookie isn't `Secure`, and `trust proxy` stays off.

On both, the sign-in and AI rate limits are counted in memory per process (per function copy on Vercel). WorkSafeBC will run its own fork (README, "Handing over to WorkSafeBC").

### Sheet data pipeline (rarely needed)

The sheet JSON is already committed. Re-run this only when adding a sheet PDF:
1. `python scripts/extract_sheets.py sheets-pdf src/data/sheets` (needs `pdfplumber`). It copies text word for word into chunks.
2. Put the PDF in `public/sheets-pdf/<sheetId>.pdf` (linked from Home and `/pdfs`).

The offline sheet search (`/sheets`, MiniSearch + MiniLM embeddings, `public/models`, `public/ort`) was removed in Nov 2026: Home replaced it on Nov 2 (edf1deb) and nothing linked to it. It is in git history if it's ever wanted again.

## Architecture

The stack is Vite + React 19 + `react-router-dom` v7, written in plain JSX (no TypeScript). The backend is Express 5 + `@libsql/client` (plain SQL, no ORM), as ESM. Check `package.json` before assuming a dependency exists: `idb-keyval` is installed; Dexie and Bootstrap/`wsbc.css` are not (`wsbc.css` comes from WorkSafeBC's CDN in `index.html`).

### What is stored where

| Data | Where | File |
| --- | --- | --- |
| Session user | localStorage `hiips360.session` + table `sessions` | `src/auth/`, `server/db/sessionStore.js` |
| Job sites, each with its `sheetIds` (up to 5 protocol sheets), checklist, visit notes, **hazards (embedded)** and `finishedAt` (null while the inspection is open; set once by Finish inspection, never cleared) | Table `jobs`, one row per job site, per officer; `sheet_ids`, `checklist` and `hazards` are JSON columns | `server/models/Job.js`, `server/routes/jobs.js`, `src/context/JobContext.jsx` |
| Photos | Table `photos`, one row per photo (BLOB + `user_id`, `job_id`, `hazard_id`); the hazard keeps `photoIds` | `server/models/Photo.js`, `server/routes/photos.js` |
| Recently viewed sheets on Home | `users.recent_sheet_ids` (JSON, 3, newest first) | `server/routes/me.js`, `src/hooks/useRecentSheets.js` |
| Protocol sheets | JSON bundled in the app, read by the server too (never in the database) | `src/data/sheets/`, `server/services/sheetCatalog.js` |
| Users | Table `users` | `server/models/User.js` |

Not stored, always worked out: hazard status, photo counts, a sheet hazard's stage/controls/legislation (read from the sheet by `sheetId` + `sheetKey`), Copy findings text, AI suggestions.

Older versions kept jobs in localStorage and hazards/photos in IndexedDB. `clearOldDeviceData()` (`src/data/store.js`, called from `main.jsx`) deletes them once per device: the team chose a fresh start over migrating test data.

### Frontend

- `src/App.jsx`: all routes. Public pages (`/`, `/login`, `/register`) use `PublicLayout` (header, no nav). Signed-in pages are wrapped in `RequireAuth` → `JobProvider` → `HazardProvider`. `/jobs` uses `<Layout showNav={false}/>`; the rest use `<Layout/>`. The Dashboard tab was removed (Oct 2026), and the separate Summary page was removed (Nov 2026, d8bb244) when the Hazards list took over its job. Don't add either back without asking the team. Routes that need a fixed path under `/hazard/` must be declared before `/hazard/:id`, or the detail page treats the word as a hazard id.
- `src/components/Layout.jsx`: the header, the `<Outlet/>`, and the bottom nav driven by `NAV_ITEMS`. A new top-level page needs entries in both `App.jsx` and `NAV_ITEMS`.
- `src/pages/<Name>/<Name>.jsx` + `<Name>.css`: one folder per page, with `<div className="page-content">` as the root. Never use a bare `content` class: `wsbc.css` defines `.content` as `position:absolute; inset:28px 0 0` with a grey border, which covers the header.
- **Sheet data** (`src/data/sheets/`): every `*.json` in the folder is loaded through `import.meta.glob`, so dropping in a file adds a sheet. `catalog.js` and `sheetContent.js` are plain ESM with no Vite features, because the server and `node --test` import them too. Keep them that way. `sheetContent.js` parses the two sheet layouts ("Hazard: … Control: … Legislation: …" blocks, and "Does this industry … contain hazards relating to X?" questions, where a named topic listed after the "other specific hazards" question is a hazard too) into hazards and the Preparation / PPE / Arrival / Walk through checklist.
- `src/data/syncSheetHazards.js`: a pure function over one job's hazards deciding what happens when its sheets change. It adds each chosen sheet's hazards in order (`source: "sheet"`, `sheetId`, `sheetKey`), adds a hazard that two sheets both list (same name) only once, from the first, removes a removed sheet's hazards only if nobody has worked on them (no photo, comment or not applicable), and never touches officer-added hazards (`source: "officer"`). The server runs it (`PUT /api/jobs/:jobId/sheets`); keep it plain ESM. The job's checklist is the sheets' checklists combined (`combineChecklists` in `sheetContent.js`, `getJobChecklist` on both sides).
- `src/data/finishCheck.js` and `src/data/jobVisits.js` (FEAT-7) are plain ESM shared with the server too; keep them that way. `finishSummary` is the finish rule (no hazard Unaddressed, no checklist item To review; visit notes are optional), used by `POST /api/jobs/:jobId/finish` and by the review sheet. `planNewJob` decides what adding a label does: reopen the site's visit that isn't finished, or, once every visit is finished, create the next numbered one ("Oak St yard (2)", then "(3)"; the first visit keeps its plain name, and numbers are never reused). `POST /api/jobs` and the Jobs page's note both use it. Labels match like the database's index: case doesn't count, accents do.
- **Finished inspections (FEAT-7)** can never be reopened (team decision) or deleted. `isFinished` from `useJobs()` makes every page read-only: Hazards hides Log hazard and the rows' Not applicable / Undo, hazard detail makes the comment `readOnly` (so it can still be copied) and turns off Add photo and Not applicable, Log hazard redirects to `/hazard`, Planning locks the checklist (`aria-readonly`) and visit notes, Home hides the × and the sheet pickers, and the Jobs page lists them under Finished with no ×. These pages show `src/components/ReadOnlyBanner.jsx`; Download PDF still works. The change functions in `JobContext` and `HazardContext` do nothing for a finished job, and a 423 from the server (finished on another device) shows its message and reloads the job. `finishJob` first sends everything waiting (the save queue and changes still in flight, `sendEverything`) and refuses if any of it couldn't be saved, so nothing typed is lost. The flow is `src/pages/Hazard/FinishInspection.jsx`: an outline Finish inspection button on Hazards (Log hazard stays the page's one primary), a review sheet that always opens first and lists what is left, then "Finish this inspection?".
- `src/context/JobContext.jsx` holds `jobs` and `currentJob` (the most recently opened job, with its hazards), and renders a loading/"Try again" screen until the jobs have loaded. All calls go through `src/data/api.js`.
- **Saving.** Saves that wait for typing to pause (comments, visit notes) share one `createSaveQueue()`, and every other change flushes it first, so changes reach the server in order. A save that fails for a temporary reason (no connection, 5xx) goes back in with `retryLater`. Answers to queued saves must go through `confirmSavedJob`, not `replaceCurrentJob`: a late retry must never change which job is current. Sign out goes through `signOut` from `useJobs()`, which sends waiting saves (up to 5 s) before ending the session (B-13).
- `src/context/HazardContext.jsx`: hazards come from `currentJob.hazards`, and each change answers with the updated job. Comment and not-applicable edits show at once as drafts on top of the job until the server confirms them, and a failed save keeps its draft so the text stays in the box. Photos are shrunk (`shrinkImage`, 1600px JPEG) before upload, and `photos` is a list of `/api/photos/<id>` URLs. Passing `photos` to `updateHazard` means "keep only these".
- **Planning visit notes** are shown from `currentJob.visitNotes`, with unconfirmed drafts applied by `JobContext`. Don't keep a second copy in the page: it goes stale when the page remounts.
- `src/data/hazardStatus.js`: hazard status (`unaddressed`, `reviewed`, `na`) is derived, never stored. `notApplicable` wins, then any photo counts as reviewed. Use `getHazardStatus`/`groupByStatus`.
- **Hazards** (`/hazard`) is also the summary. It records findings only and never states compliance (PRD hard limits 1 and 2). "Copy findings" is plain text for the officer's own report.
- `src/pages/Hazard/suggestHazard.js` and `src/pages/Homepage/matchSheets.js` are the only files that call `/api/ai`. Both post `FormData` (`text`, `photo`) and throw Errors with messages that are safe to show.
- `src/auth/`: `authService.js` is the only file that talks to `/api/auth`. The last signed-in user is cached in localStorage so an officer with no signal stays signed in, and a real 401 clears it. A sign-out that can't reach the server leaves `hiips360.signOutPending`, and `getSession` ends the server session before anything else, so on a shared device the next reload can't sign the previous officer back in (B-13). `validation.js` is shared by the browser **and** the server, so keep it free of browser APIs.
- **Bot check (FEAT-10, B-35).** Sign in and Create an account carry a Cloudflare Turnstile widget (`src/components/Captcha.jsx`), which replaced the shared site password the client first asked for. The site key comes from `GET /api/auth/captcha` (via `getCaptchaSiteKey` in `authService.js`), not the build. The widget's `onChange` gives `""` (not ready: block the submit), a token, or `null` (check off or server unreachable: send anyway and let the server answer). Tokens work once, so call `ref.reset()` after every failed submit. `server/services/captcha.js` verifies the token in `routes/auth.js` after form validation and before any database work: 400 when missing or rejected, 503 when Cloudflare can't be reached. With `TURNSTILE_SITE_KEY`/`TURNSTILE_SECRET_KEY` unset the check is off (local, `npm test`, `test:db`); the keys are read per request so tests can toggle them.
- `src/data/store.js` has `newId()`. Use it instead of `crypto.randomUUID()`, which only exists over HTTPS/localhost and breaks when testing on a phone over LAN HTTP.
- PWA: `vite-plugin-pwa`, configured in `vite.config.js` (which keeps `/api/` out of the navigate fallback). Icons in `public/` are generated from `pwa-assets.config.js` + `public/logo.svg`.
- `src/styles/tokens.css`: WorkSafeBC design tokens (`--wsbc-*` colours, `--font-*`, `--fs-*`). Page CSS depends on these, so don't use hard-coded colours. It also defines `--safe-top` / `--safe-bottom` (the iPhone's Dynamic Island and home indicator, from `env(safe-area-inset-*)`): a new full-height or edge-pinned element must pad with these, never a fixed number.

### Backend (`server/`)

- `index.js` opens the database and listens (local and Railway); `api/index.js` is the Vercel entry. `app.js` holds the middleware, the session (httpOnly cookie `hiips360.sid` stored in the `sessions` table by `db/sessionStore.js`) and the JSON error handler. Errors are always `{ error }`.
- `db/client.js`: the one connection (`openDb`, then `db.get/all/run/batch` with `?` placeholders; `batch` is one transaction). A local file gets a single connection (`concurrency: 1`): with several, one connection's read can block another's commit (`SQLITE_BUSY`). `isUniqueError`/`isCheckError` recognise constraint errors.
- `middleware/requireAuth.js`: answers 401 `{ error: "Not signed in." }` when there is no session, and otherwise sets `req.userId`. Put it on any route that needs an officer.
- `routes/ai.js`: both routes use `requireAuth`, share a limit of 30 requests per 15 minutes, and take multipart `text` and/or `photo`. `POST /api/ai/suggest-hazard` returns one hazard name, plus `matchId` when given the job's hazards, which powers Log hazard's "Similar to …". `POST /api/ai/match-sheet` returns up to 3 `{ sheetId, reason }` from the catalogue, and drops unknown or repeated ids.
- `services/gemini.js`: the only place that talks to Gemini. It races `GEMINI_MODEL` against `GEMINI_FALLBACK_MODEL` and then `GEMINI_SECOND_FALLBACK_MODEL` when one is slow (>2.5 s) or fails. Set a fallback to empty in `.env` to turn it off. When a model was out of quota (Gemini 429) and none answered, it rejects with code `BUSY` and the route answers 503 with a wait message instead of the 502 (B-11). Officer text is treated as data, not instructions. `services/sheetCatalog.js` builds the catalogue Gemini picks from out of the same `src/data/sheets/*.json`.
- `routes/jobs.js`, `routes/photos.js`, `routes/me.js`: the data API (route list at the top of each file). Every route uses `requireAuth`, and every query includes the session's `userId`, so another officer's job, hazard or photo answers 404. Changes answer with the whole updated job `{ job }`. Ids are 24 hex characters (`db/values.js` `newId`, the same shape as the old MongoDB ids); ids in URLs that aren't also get 404 (`routes/ids.js`). Every change goes through `changeJob` in `routes/jobs.js`: read the job, edit a copy, `Jobs.save()` it, which writes only `WHERE rev = ? AND finished_at IS NULL`, and start again on a fresh copy if `rev` moved. So a change never overwrites one that landed in between, and a finish that lands mid-request still wins. A finished job answers 423 `{ error }` for every change, `DELETE` included, while reading it, `open` and its photos still work. Another officer still gets 404, never 423. A new change route must go through `changeJob`. `POST /:jobId/finish` checks `finishSummary` on the copy it writes; finishing a finished job answers 200 with it unchanged, so a retry after a lost answer is harmless. `tests/db/jobs-api.test.js` covers each route, ownership, races and the limits.
- `routes/photos.js` answers `private, no-cache` with an `ETag` on purpose: a long `max-age` would let the browser cache get around the ownership check on a shared device.
- `models/Job.js`: one row per job site with its hazards **embedded** as JSON (a sheet change or a delete touches one row, so it can't half-happen). Unique `(user_id, label_key)`, where `label_key` is the label in lower case (case doesn't count, accents do, like `sameLabel` in `jobVisits.js`), and `(user_id, last_opened_at DESC)` for the list. `rev` goes up on every update. `jobProblems`/`checkJob` are the rules every job meets before it's written (limits, hazard fields, sheet vs officer hazards); a failure is a `ValidationError`, which `app.js` answers with 400. `Jobs` is a plain object so tests can wrap `Jobs.find` (DB-13b). Timestamps are ISO strings from `now()` in `db/values.js`, which never repeats within a process so the list order never ties.
- `db/limits.js`: every limit (200 hazards per job, 20 photos per hazard, 10 MB per photo, text lengths, 3 recent sheets). Models and routes read it; after changing a number restart the API. `db/schema.js`: the tables and indexes. Its CHECK constraints are a backstop for the shape only (valid JSON of the right type, allowed photo types, size matches the bytes); the limits stay in JS so changing one needs no migration. `tests/job-shape.test.js` covers `jobProblems`; `tests/db/` the constraints, routes, races and that every query uses an index (`EXPLAIN QUERY PLAN`; the queries are exported as `SQL` from each model).
- Write order when two tables are involved: a photo is saved before its id goes on the hazard (and deleted again if that fails); deleting a hazard removes it from the job first and its photos after. A failure in between leaves only an unreachable photo, never a broken image. Deleting a job removes the job and its photos in one `batch` (transaction).

## Design system constraints

The UI follows the WorkSafeBC UX/UI Design System (README, "UI and design system"):
- Do not change the fonts (Halis headings, Noto/Verdana body) or the palette. Use the tokens.
- Use one primary button per page and outline secondary buttons. Action labels are sentence case.
- Target WCAG 2.1 AA. The README notes that some default pairings fail contrast, for example orange H2 text on white.
- For mobile patterns (action and tab bars, sliding cards, modals, collapse lists, snackbars), follow the MobileSafe component set. Modals are native `<dialog>`s opened with `showModal()` (the page behind goes inert, focus stays inside, Escape closes them); see `FinishInspection.jsx` for a half modal (bottom sheet, padded with `--safe-bottom`) and a centred one. The global `h2` rule makes headings orange in the heading font, so override it inside a dialog.

## Gotchas

- Import paths are case-sensitive on Linux/CI but not on Windows, where this team develops. The component `HomePage` lives in `Homepage/Homepage.jsx`.
- The service worker precaches only `js`, `css` and `html` (`workbox.globPatterns` in `vite.config.js`). Keep it that way: a file over Workbox's 2 MiB limit fails `npm run build` (B-14). `npm run build` and `npm run lint` both pass on `main` (B-14, B-15 fixed Nov 2026).
- Known bugs are tracked in the team's Google Sheet `S3_TestingLog_G09` (Test Cases, Test Runs, Bugs; IDs `TC-nn` and `B-nn`). Code comments and commits refer to those IDs.
- `npm run dev:api` uses `node --watch`, which also restarts when files in `node_modules` change (e.g. right after `npm install`). A 502 just after startup usually means the API is mid-restart; wait for "HIIPS360 API on ...".
- The libSQL driver keeps an `EXPLAIN` statement active until it's garbage collected, which blocks the next commit on that connection. Run `EXPLAIN` on a separate client, as DB-26 does.
- If Vite logs `http proxy error ... ECONNREFUSED` (502 in the browser), the API isn't running or hasn't finished connecting yet.
- `GEMINI_API_KEY` is never imported into `src/`. Anything under `src/` ends up in the public bundle. AI calls go through `/api/ai`.
- If you get model-not-found errors, check `GEMINI_MODEL` and the fallback names in `.env` against the Gemini models list. `.env` values win over the defaults in `gemini.js`.
- Outside production, the 502 from `/api/ai` includes the raw Gemini error message. In production it is hidden.
- `src/data/recentSheets.js` now holds only date wording: "Started Nov 20 · Last opened 2 days ago" on the Jobs page and "finished on Oct 14, 2026" on a finished inspection (`formatDay`, `formatWhen`, `formatFullDay`, `formatFullDayTime`, tested in `tests/job-dates.test.js`). Home's "Recently viewed" list comes from `src/hooks/useRecentSheets.js` (the API).
- A visit's number is part of its label ("Oak St yard (2)"), so the unique `{ userId, label }` index still holds. The catch: a site whose real name ends in " (2)" reads as visit 2 of the name before it. A real product would keep the visit number in its own field.
