# HIIPS360
An officer support/guidance tool.

> **Read this first.** HIIPS360 is a prototype built to learn whether officers would use a digitized version of the HIIPS sheets. It does not connect to WorkSafeBC systems, it does not write the inspection report, and everything it shows is a suggestion the officer confirms, edits or sets aside. It supports the officer's judgement. It does not replace it, and it does not change the inspection process, the officer's authority or the regulation.

---

## Table of contents

1. [The problem](#the-problem)
2. [What HIIPS360 does](#what-hiips360-does)
3. [A walk through a site visit](#a-walk-through-a-site-visit)
4. [How it fits with the inspection report](#how-it-fits-with-the-inspection-report)
5. [Scope: MVP and what comes later](#scope-mvp-and-what-comes-later)
6. [Project status](#project-status)
7. [Who it is for](#who-it-is-for)
8. [Design principles](#design-principles)
9. [Technical overview](#technical-overview)
10. [Handing over to WorkSafeBC](#handing-over-to-worksafebc)
11. [Getting started](#getting-started)
12. [Deploying](#deploying)
13. [Working on the code](#working-on-the-code)
14. [Content and ownership](#content-and-ownership)
15. [How we will know whether it worked](#how-we-will-know-whether-it-worked)
16. [Risks and known limitations](#risks-and-known-limitations)
17. [Project documents](#project-documents)

---



## The problem

Prevention Field Services officers produce roughly 50,000 inspection reports a year, about a quarter of them in construction. On every visit the officer has to establish two things: what hazards the work carries, and whether the employer has identified and controlled them.

WorkSafeBC already has the answers written down.

- The **Hazard Identification Inspection Protocol Sheets (HIIPS)** are organized by classification unit. Each one pairs a hazard with the control expected and the regulation that governs it, and sets out the officer's own protective equipment and on-site practices.
- The **OHS Regulation app** searches the law by keyword.

Neither is reachable in the way an inspection needs:

- Each sheet is a PDF of twenty pages or more.
- The library cannot be searched as a set.
- The sheets are not linked to the regulation text they cite.
- The OHS Regulation app knows nothing about the hazards of a particular site.

So the officer bridges the two from memory. That works for familiar work and less well for everything else. A newer officer, or one assigned outside their usual area, has no accumulated pattern to draw on. Hazards that cross into other parts of the regulation are the hardest to catch. A wood framing site brings machine and equipment lockout through saw blade changes and temporary power, and an officer would not think to look for that under framing.

**The cost shows up as uneven inspection quality, not as a visible failure.** A hazard that is passed is a control the employer is never asked about.

## What HIIPS360 does

HIIPS360 makes what the sheets already contain available at the moment it is needed. It connects four things the officer currently holds together from memory:

```
  Type of work  ──▶  Hazards  ──▶  Controls expected  ──▶  Governing regulation
  (from a photo)     (incl. those      (with questions        (Act, OHS Regulation,
                     crossing in        to ask and the         policies, guidelines,
                     from other         order to consider      standards)
                     parts of the       them)
                     regulation)
```

| Capability | What the officer gets |
|---|---|
| **Identify the work** | Photograph the site and be offered the protocol sheet that applies. Confirm it or change it. |
| **Hazard guidance** | A list of the hazards for that work to walk the site against, including cross-over hazards that are easy to walk past. Detail stays out of the way until a hazard is opened. |
| **Controls and risk** | For an opened hazard: questions for the employer and workers, the controls that should be present, the order controls should be considered in, and what raises or lowers the risk. |
| **Regulation reference** | Move from a hazard directly to the wording of the requirement that governs it, without searching the law separately. |
| **Evidence and summary** | Attach photos to a hazard, or mark it not applicable to this site. Review a summary showing every hazard on the sheet was addressed before leaving. |

The hierarchy is where the value sits. Recognizing that a ladder carries a fall risk is the easy part. What follows is the order of consideration (aerial lift, then scaffold or work platform, then ladder) with the requirements for inspection, training and safe access. The sheets hold that reasoning. HIIPS360 delivers it at the site, so a hazard the officer can name becomes an inspection they can defend.

## A walk through a site visit

An officer pulls up to a residential construction site. It was booked as framing, but the crew is also forming concrete and there is a scaffold up the side of the building.

1. **Arrive and photograph.** HIIPS360 offers the protocol sheet for framing or residential forming and flags scaffolds as related work. The officer accepts both.
2. **Glance at the plan.** The sheet lists the protective equipment for this kind of site, which the officer already has, and raises questions about engineered drawings and fall protection.
3. **Walk the site.** Perimeter fall protection is in place, so the officer records a photo showing it was reviewed.
4. **Open a hazard that looks wrong.** A ladder to the second floor is not secured and sits at the wrong angle. The sheet shows the questions to ask, the controls that should be there, the angle and extension requirements, and the regulation behind them. The officer photographs it from two angles.
5. **Mark what does not apply.** Confined space does not arise, so the officer marks it not applicable.
6. **Catch the hazard that crosses in.** Table saws are running without guarding. The sheet raised this under lockout and safeguarding even though the site was booked as framing. The officer would not have looked for it. Another photo goes against that hazard.
7. **Review before leaving.** In the truck, the summary shows every hazard on the sheet is either reviewed with evidence attached or marked not applicable. Nothing was missed.
8. **Write the report as usual.** The officer moves on and writes the inspection report in the usual way, outside HIIPS360.

## How it fits with the inspection report

HIIPS360 sits *before and alongside* the report, not in it. The sample inspection report in this project (a fall protection stop-work inspection at a two-storey townhouse under construction with roofing underway) shows the chain of reasoning HIIPS360 is meant to support:

| Officer's observation | Governing requirement cited |
|---|---|
| Workers on a 5:12 sloped roof with no fall protection, exposed to a 24 ft fall onto hard ground | OHS Regulation 11.2(1)(a): a fall protection system is required when a fall of 3 m (10 ft) or more may occur |
| Damaged or untagged equipment, workers unable to inspect a harness, a supervisor who did not correct unsafe conditions | Workers Compensation Act 21(2)(e): instruction, training and supervision |
| High risk of serious injury or death | Workers Compensation Act 90(1)(a): stop-work order |

That hazard-to-control-to-requirement reasoning is what HIIPS360 makes reachable on site. The observations, the judgement and the orders remain entirely the officer's, and the report is still written in the usual way.

## Scope: MVP and what comes later

The MVP is the smallest version worth using. It runs from arrival to leaving the site, and an officer can start an inspection, work through it and finish it without leaving the tool.

**First release (MVP)**

- Identify the work from a photo taken on site, and confirm or change the sheet offered
- Show the hazards for that work, including those that cross in from other parts of the regulation
- Show the controls expected for each hazard, and the regulation that governs it
- Attach one or more photos to a hazard, or mark it not applicable
- Review the summary before leaving the site

See [Project status](#project-status) for how much of this is built.

**Left for later**

- Inspection preparation before the officer leaves: the plan, the protective equipment and site practices, and describing a job in words (typed or spoken) instead of photographing it
- Wider legal search across the Act, the Regulation, policies and guidelines together
- Employer conversation features: plain-language explanations of requirements, showing the employer a photo, and pointing to where a requirement is published

Each is useful, and none is needed to prove the concept holds.

## Project status

The prototype covers the whole MVP flow, from picking a job site to a findings PDF. It is a student prototype (Fall 2026), not a WorkSafeBC system, and it says so in the app.

**Built**

| Area | What exists |
|---|---|
| Landing, sign-in, register (`/`, `/login`, `/register`) | Says plainly that this is a prototype and offers to install the app. Accounts are stored in the database; sessions are an httpOnly cookie. Sign-in and registration have a bot check (Cloudflare Turnstile) once its keys are set. |
| Job sites (`/jobs`) | Each officer has their own list of job sites, in progress and finished, with when each was started and last opened or finished. Opening one makes it the current job, shown in the header. Adding a finished site's name again starts a new, numbered visit ("Oak St yard (2)"). |
| Pick the protocol sheet (Home, `/home`) | Browse or search the sheets by name, or describe the work (or take a site photo) and ask Gemini to suggest up to three. A job can have up to 5 sheets. Every suggestion can be accepted, changed or ignored. |
| Planning (`/planning`) | The chosen sheets' checklist for before and during the visit (Before you go, On arrival, Walking the site), each item marked ready or not applicable, plus visit notes. |
| Hazards (`/hazard`) | The job's hazards from its sheets, in Unaddressed / Reviewed / Not applicable tabs. This page is also the summary, and **Download PDF** exports the findings (hazards, comments, photos). It records findings only and never says whether a site complies. |
| Finish inspection (on Hazards) | A review of the inspection, then a last check, then it is finished for good. It can be finished once no hazard is Unaddressed and no checklist item is To review (visit notes are optional). A finished inspection is read-only on every page and on the server; it can still be opened and its PDF downloaded, but not changed or deleted. |
| Hazard detail (`/hazard/:id`) | The sheet's guidance for that hazard (stage, controls, legislation), a comment, photos, and Not applicable. |
| Log hazard (`/hazard/new`) | Add a hazard the sheet doesn't list: a photo and/or description, a Gemini suggestion for its name that the officer edits, and a check for a similar hazard already on the job. |
| Sheet PDFs (`/pdfs`) | The original HIIPS PDFs. |
| Install | Installable PWA. The last signed-in officer stays signed in with no signal; saving needs a connection. |

**Not built, or deferred**

| Piece | State |
|---|---|
| Working offline (saving on the device, then syncing) | Deferred by the team. Saving needs a connection; unsaved comments stay on screen and are retried. |
| Regulation text | A hazard shows what its sheet says about the legislation and the sections it cites. It doesn't open or quote the regulation itself. |
| Voice input on Log hazard | Deferred. Officers can type a description or attach a photo. |
| Only 4 sheets | Log Transport, Long-term Care, Motion Picture / TV Production and Performing Arts. Adding a sheet is described under [Working on the code](#working-on-the-code). |

Known bugs and test results are in the team's Testing Log (Google Sheet, IDs `TC-nn` for tests and `B-nn` for bugs).

## Who it is for

**Prevention officer.** Inspects workplaces across the range of work their region covers. Some of it they see constantly and know without thinking. Some they meet a few times a year, or for the first time. On any inspection they need the hazards that belong to the work in front of them, the controls that should be there, and the regulation behind both. The tool most helps a newer officer or one working outside their usual area, and it narrows the distance between an officer's strongest area and their least familiar one.

**Employers benefit indirectly.** Employers carry no written hazard assessment requirement, so the officer's ability to discuss hazards, controls and requirements is what moves their practice. An officer holding the hazard, the control and the requirement together can explain why something matters, not just cite the rule. That supports consult, educate and enforce.

## Design principles

- **Suggestion, not decision.** Every result can be confirmed, edited or set aside by the officer.
- **Reachable without the photo.** Identifying work from a photograph is the least certain part of the technology, so the guidance must be reachable by browsing the sheet library even when photo matching fails.
- **The site is the context.** Detail stays out of the way until the officer opens a hazard, and the officer should never be searching while standing in front of the work.
- **Works where the work is (deferred).** Field sites have poor or no connectivity, so a production tool would store inspection state on the device first and treat the network as optional. The team has deferred this for the prototype: inspections are saved to the database through the API, and device-first storage and sync come later.
- **Follows the WorkSafeBC design system.** See [UI and design system](#ui-and-design-system).
- **Says what it is.** The prototype states plainly, at every showing, that it is a prototype and not a product.
## Technical overview

| Layer | Choice | Notes |
|---|---|---|
| Front end | React 19 + Vite, `react-router-dom` v7, plain JSX (no TypeScript) | Mobile first. All routes are in `src/App.jsx`. |
| Install shell | `vite-plugin-pwa` (Workbox service worker, web manifest) | Precaches only `js`, `css` and `html`. |
| API | Express 5 (ESM) in `server/`, SQL through `@libsql/client` | On Railway the same service also serves the built front end; on Vercel the API is one function and Vercel serves the front end. Either way the browser talks to one origin. |
| Database | SQLite / libSQL | A local SQLite file per developer (`hiips360.db`, nothing to install); a hosted [Turso](https://turso.tech) database in production. |
| AI | Google Gemini through `@google/genai`, server side only | Suggests sheets and hazard names. The key never reaches the browser. |
| Protocol sheets | JSON in `src/data/sheets/`, bundled with the app | Never stored in the database. The server reads the same files. |
| Styling | `wsbc.css` from WorkSafeBC's CDN, plus `src/styles/tokens.css` | See [UI and design system](#ui-and-design-system). |

### What is stored where

| Data | Where |
|---|---|
| Accounts | Table `users` (bcrypt password hash), plus the 3 most recently viewed sheets |
| Sessions | Table `sessions`, cookie `hiips360.sid` (httpOnly, `SameSite=Lax`, `Secure` in production, 30 days) |
| Job sites, with their sheets, checklist, visit notes, **hazards** and when the inspection was finished | Table `jobs`, one row per job site per officer; the hazards, checklist and sheets are JSON columns in it |
| Photos | Table `photos`, one row per photo (the image bytes as a BLOB); the hazard keeps their ids |
| Protocol sheets | `src/data/sheets/*.json` in the app |
| On the device | The last signed-in officer (so a reload with no signal stays signed in) and the app shell |

Not stored, always worked out: a hazard's status (not applicable wins, then any photo counts as reviewed), its guidance (read from the sheet), the findings PDF, and AI suggestions.

### Project structure

```
api/index.js            Vercel's entry point: opens the database once and hands /api/* to the Express app
vercel.json             Vercel build, rewrites (/api/* to the function, everything else to index.html)
railway.json            Railway build, pre-deploy and start commands
server/
  index.js              Opens the database, creates missing tables, starts the API (local and Railway)
  app.js                Middleware, session, JSON error handler; serves dist/ in production on Railway
  config.js             Reads and checks the environment
  db/                   client.js (the connection), schema.js (tables), limits.js (every size limit), sessionStore.js
  middleware/requireAuth.js
  models/               User, Job (with embedded hazards, and the rules a job must meet), Photo
  routes/               auth, jobs, photos, me, ai (route list at the top of each file)
  services/gemini.js    The only file that talks to Gemini
  services/sheetCatalog.js  The sheet list Gemini picks from
src/
  App.jsx               Every route
  components/           Layout (header, bottom nav), PublicLayout, RequireAuth, ...
  context/              JobContext (jobs, current job, saving), HazardContext (hazards, photos)
  data/api.js           The only file that calls /api/jobs, /api/photos and /api/me
  data/sheets/          The sheet JSON, the catalogue, and sheetContent.js (hazards and checklist from a sheet)
  data/syncSheetHazards.js  What happens to a job's hazards when its sheets change (runs on the server)
  data/finishCheck.js   What has to be done before an inspection can be finished (shared with the server)
  data/jobVisits.js     Numbered visits to a finished site, "Oak St yard (2)" (shared with the server)
  auth/                 authService.js (the only file that calls /api/auth), validation.js (shared with the server)
  pages/<Name>/         <Name>.jsx + <Name>.css, one folder per page
  styles/tokens.css     WorkSafeBC design tokens (--wsbc-*, --font-*, --fs-*)
scripts/                db-setup, ai-smoke (live Gemini check), extract_sheets.py (PDF to sheet JSON)
tests/                  node:test suites; tests/db/ runs the API against a throwaway SQLite file
```

### API

Every route except sign-in needs a signed-in officer, and every query is limited to that officer's data: another officer's job, hazard or photo answers 404. Errors are always `{ error }` with a message that is safe to show. Each route file lists its routes at the top.

| Area | Routes |
|---|---|
| Auth (`server/routes/auth.js`) | `POST /api/auth/register`, `POST /api/auth/login` (both need a Turnstile token when the keys are set), `POST /api/auth/logout`, `GET /api/auth/me`, `GET /api/auth/captcha` (the site key, or `null`) |
| Jobs (`server/routes/jobs.js`) | List, create, open and delete job sites; set their sheets, checklist and visit notes; add, change and delete hazards and their photos; finish an inspection (`POST /api/jobs/:jobId/finish`). Changes answer with the whole updated job. A finished inspection is read-only: every change to it answers 423. |
| Photos (`server/routes/photos.js`) | `GET /api/photos/:photoId` |
| Me (`server/routes/me.js`) | `GET` and `POST /api/me/recent-sheets` |
| AI (`server/routes/ai.js`) | `POST /api/ai/suggest-hazard`, `POST /api/ai/match-sheet` |
| Health | `GET /api/health` answers `{ ok, db }`; the host uses it to check the service is up |

Limits: failed sign-in or register attempts, 20 per 15 minutes; AI requests, 30 per 15 minutes per IP; 200 hazards per job, 20 photos per hazard, 10 MB per photo (`server/db/limits.js`). The app shrinks photos to 1600 px before uploading.

### Where content comes from

All hazard, control, and regulation content comes from the existing HIIPS sheets and the published Act, Regulation, policies and guidelines. HIIPS360 does not author safety guidance.

### UI and design system

Built against the [WorkSafeBC UX/UI Design System](https://ux-static.online.dv.worksafebc.com/) (`wsbc.css` and Font Awesome 4.7).

- **Templates:** use one of the three provided (fixed, fluid or mixed). A mobile-first inspection flow will lean on the MobileSafe component set (action and tab bars, sliding cards, half and full modals, collapse lists, snackbars).
- **Typography and colour:** Halis headings with Noto Sans or Verdana body text, and the warm grey palette. Do not change fonts or colours. In code, use the variables in `src/styles/tokens.css` rather than hard-coded colours.
- **Buttons:** one primary per page, secondary buttons outlined, sentence-case action labels.
- **Feedback:** the autosave snackbar for save confirmation, and alerts at the top of the page with the alert icon.
- **Accessibility:** target WCAG 2.1 AA. Some default palette pairings fall short of AA contrast, for example white text on the standard blue button, white on orange, and orange text on white. The landing page uses black on orange (8.3:1) and a body-copy outline button (10.4:1) instead. Review these pairings with the UX team before release.
- **Touch targets:** at least 44px, and press feedback respects reduced motion.

## Handing over to WorkSafeBC

At the client meeting on 23 November 2026, WorkSafeBC chose to run its own copy of HIIPS360: fork this repository on GitHub and host the fork on accounts WorkSafeBC controls. Nothing is transferred from the student team, and the team never has access to WorkSafeBC's copy or its data. This section is the checklist. The detailed steps are under [Deploying](#deploying).

**Fork it before the course ends.** This repository is public but sits on a student's personal GitHub account. A fork made now keeps WorkSafeBC's copy safe whatever happens to this one after Fall 2026.

### Accounts you need

| Service | What it does | Cost for a prototype |
|---|---|---|
| GitHub | Holds your fork of the code. The host deploys from it. | Free |
| [Vercel](https://vercel.com) or [Railway](https://railway.com) (pick one) | Runs the app: the web app and the API. | Vercel's free Hobby plan is for personal, non-commercial use, so an organization needs Pro. Railway is paid by usage after its trial. Check each pricing page. |
| [Turso](https://turso.tech) | The database: accounts, job sites, hazards and photos. | The free plan has a few GB of storage (check Turso's pricing page). Photos are shrunk to roughly 0.3 to 1 MB each, so a pilot fits; wider use needs a paid plan. |
| [Google AI Studio](https://aistudio.google.com/) (a Gemini API key) | Suggests protocol sheets and hazard names. | The free tier allows about 5 requests a minute and 20 a day per model (Nov 2026). Fine for demos, too small for officers using it every day. Turn on billing for real use. |
| [Cloudflare](https://dash.cloudflare.com/) (Turnstile) | The bot check on sign-in and registration. | Free |

Everything except the AI suggestions works without a Gemini key, and officers can always pick sheets and name hazards themselves.

### Steps, in order

1. **Fork.** Open this repository on GitHub, click **Fork**, and choose WorkSafeBC's account or organization.
2. **Database.** Create a Turso database and copy its URL and a token ([Deploying, The database](#the-database-turso)).
3. **Gemini key.** In Google AI Studio, **Get API key**. It goes only in the host's variables, never in the code.
4. **Deploy the fork** on [Vercel](#vercel) or [Railway](#railway) with `TURSO_DATABASE_URL`, `TURSO_AUTH_TOKEN`, a new `SESSION_SECRET` and `GEMINI_API_KEY` (and `NODE_ENV=production` on Railway only).
5. **Bot check.** Create a Turnstile widget for your web address and add its two keys ([Bot check](#the-bot-check-turnstile)).
6. **Check it.** `https://<your-address>/api/health` should answer `{"ok":true,"db":"connected"}`. Create an account (the check appears above the button), then walk through the demo scenario at the end of [Getting started](#getting-started).
7. **Share the address** with the officers taking part. Anyone can create an account; the bot check keeps out automated sign-ups.

The new copy starts with an empty database, so officers create new accounts. Nothing from the student team's copy needs to come across: it holds only test accounts and test data.

### Secrets

- Every secret lives in the host's variables. `.env` is for a developer's own computer and is never committed.
- Make new ones for your copy: `SESSION_SECRET`, the Gemini key and the Turnstile keys. Never reuse the student team's.
- Changing `SESSION_SECRET` later signs everyone out. Nothing else is lost.

### Keeping it running

- Every push to the fork's main branch deploys again. The API creates any missing tables and indexes when it starts, so there is nothing to run by hand.
- The automated checks (lint, build, tests) run on GitHub Actions. GitHub turns Actions off in a new fork: turn them on in the fork's **Actions** tab.
- Adding a protocol sheet is described under [Working on the code](#working-on-the-code). What isn't built yet is listed under [Project status](#project-status), and known limits under [Risks and known limitations](#risks-and-known-limitations).
- If Cloudflare is ever down and officers can't sign in, delete the two `TURNSTILE_` variables on the host. The check turns off when the server restarts, with no rebuild; put them back afterwards.

### What the student team does

After the final presentation (30 November 2026), the team shuts down its own hosting project, database, Gemini key and Turnstile widget. They hold only test data, so nothing is lost.

## Getting started

Running it on your own computer needs Node.js and a Gemini API key. The database is a SQLite file the API creates in the project folder, so there's nothing else to install, and each developer's test accounts stay on their own computer. [AUTH_BACKEND_SETUP.md](AUTH_BACKEND_SETUP.md) has a step-by-step guide, with what the terminal should print.

**Prerequisites**

- Node.js 24 (`.nvmrc`; `engines` is `24.x`)
- A Gemini API key: sign in at [Google AI Studio](https://aistudio.google.com/), then **Get API key**. The free tier is enough to try it (see **Gemini free tier** below). Without a key the app runs, but sheet and hazard suggestions fail.

**1. Install and configure**

```bash
git clone https://github.com/anthonyherradura/comp_4800_g09_worksafebc_HIIPS360.git
cd comp_4800_g09_worksafebc_HIIPS360
npm install

cp .env.example .env
# Make a session secret and paste it into .env as SESSION_SECRET=
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
# Paste your Gemini key into .env as GEMINI_API_KEY=
```

**2. Run it**

```bash
npm run dev:all
```

Wait for `HIIPS360 API on http://localhost:3001 (database file:hiips360.db)`, open http://localhost:5173 and choose **Create an account**. The API creates the database file, its tables and indexes itself when it starts.

**Scripts**

| Command | Runs |
|---|---|
| `npm run dev:all` | API and Vite together (normal use) |
| `npm run dev:phone` | Same as `dev:all`, but Vite also listens on your network so a phone can open it. See **Trying it on a phone** below |
| `npm run dev` | Vite dev server only; proxies `/api` to `localhost:3001` |
| `npm run dev:api` | API only, restarts when files change |
| `npm run api` | API only, no restart on change |
| `npm run build` | Production build to `dist/` |
| `npm start` | The production server: API plus the built app from `dist/` (needs `NODE_ENV=production`; used by Railway. Vercel runs `api/index.js` instead) |
| `npm run preview` | Serves the build with Vite (also proxies `/api`). Use this to test install and offline behaviour |
| `npm run lint` | ESLint |
| `npm test` | Automated tests in `tests/`. Gemini, the network and the database are mocked, so they need no API, database or key, and use no quota |
| `npm run test:db` | The jobs and photos API against a real database: a throwaway SQLite file in a temporary folder, deleted afterwards. Needs nothing set up |
| `npm run db:setup` | Creates any missing tables and indexes by hand and prints each table's row count (the API also does this when it starts) |
| `npm run test:ai-live` | Sends about 10 real requests through the running API to Gemini and prints a results table. Start the API first. Uses your Gemini quota |

GitHub Actions runs lint, build, `npm test` and `npm run test:db` on Linux for every push to `main` and every pull request (`.github/workflows/ci.yml`).

**Environment (`.env`)**

| Variable | Needed | Value |
|---|---|---|
| `TURSO_DATABASE_URL` | On a host | The Turso database's `libsql://` URL. Leave it unset locally: the API then uses the file `hiips360.db`. A production server refuses to start without it, so a deploy never quietly starts with an empty database. |
| `TURSO_AUTH_TOKEN` | On a host | The Turso database's token. Only sent to a remote URL. |
| `SESSION_SECRET` | Yes | A random 64-character hex string (the command above). Use a different one for each developer and for production. |
| `PORT` | No | `3001` locally; `vite.config.js` proxies `/api` here. Hosts set it themselves. |
| `NODE_ENV` | On Railway | `production`. Leave it unset locally and on Vercel (`api/index.js` sets it there; setting it in Vercel's dashboard would also skip the devDependencies the build needs). In production the API serves the built app (Railway), marks the cookie Secure, trusts the host's proxy and hides Gemini's raw errors. Without it a Railway site has no front end. |
| `GEMINI_API_KEY` | For AI | Your key from Google AI Studio. The API starts without it; only `/api/ai` fails. |
| `GEMINI_MODEL` | No | The main model (default `gemma-4-26b-a4b-it`). Check names against Google's models list if you get model-not-found errors. |
| `GEMINI_FALLBACK_MODEL` | No | Started when the main model fails or takes more than 2.5 s (default `gemini-3.1-flash-lite`). Set it empty to turn it off. |
| `GEMINI_SECOND_FALLBACK_MODEL` | No | Third model, started after another 2.5 s (default `gemini-3.5-flash-lite`). Set it empty to turn it off. |
| `GEMINI_HEDGE_MS` | No | How long to wait for a slow model before starting the next one too (default `2500`). Lower answers sooner but uses quota on two models. |
| `TURNSTILE_SITE_KEY`, `TURNSTILE_SECRET_KEY` | On a host | The bot check on sign-in and registration (see **Bot check on sign-in and registration**). Set both or neither. Leave them empty locally; to try the check, use Cloudflare's test keys listed in `.env.example`. |

`.env` is git-ignored. Never commit it, and don't share your secret or your key.

**Gemini free tier.** A free key allows about 5 requests a minute and 20 a day per model (Nov 2026). Each fallback model has its own allowance, but a slow answer uses quota on two models. Once every model's allowance is used up, the officer sees "The AI is busy right now. Wait a minute and try again." (per-minute limit) or "The AI has reached today's limit." (daily limit, which resets at midnight Pacific time). Both are a 503 from `/api/ai`. For a demo or real use, turn on billing for the key's Google Cloud project, or keep a separate key, and don't spend the quota on `npm run test:ai-live` beforehand.

**Testing**

`npm test` runs the automated tests (Node's built-in test runner, so there is nothing extra to install). Each test name starts with an ID (`AI-`, `GEM-`, `CLI-`, `CON-`, `SYNC-` ...) that the Testing Log refers to. Write a known bug as a `{ todo }` test: it shows without failing the run, and starts passing once the bug is fixed.

`npm run test:ai-live` signs in as a local test account (`ai-smoke@hiips360.test`, created on the first run) and checks real Gemini answers against the reference scenario. It waits 13 s between requests to stay under the free-tier limit; set `AI_SMOKE_DELAY_MS=0` to turn the wait off. Pass a folder to also send your own photos: `npm run test:ai-live -- path/to/photos`. Only run it against your own local API: its default password is in this repository. It sends Cloudflare's dummy captcha token, so it works with the Turnstile keys unset or set to the test keys, and is refused by real keys.

**Trying it on a phone**

1. Put the phone and the laptop on the same Wi-Fi. Campus Wi-Fi usually stops devices from reaching each other; if the phone can't load the page, turn on the phone's hotspot and connect the laptop to it.
2. On Windows, set that network to **Private** (Settings > Network & internet > your connection > Network profile type). If Windows Firewall asks about Node.js, allow it on private networks.
3. Run `npm run dev:phone` and open the `Network:` address that Vite prints (for example `http://192.168.1.68:5173`) on the phone. Only port 5173 needs to be reachable; Vite passes `/api` on to the API.
4. Sign in and use the app. The camera works through the photo boxes on Home and Log hazard. Installing to the home screen needs HTTPS, so test that on a deployed build instead.

**Common problems**

| You see | Fix |
|---|---|
| `http proxy error ... ECONNREFUSED` in Vite, or a 502 | The API isn't running, or was still starting (`npm run dev:api` also restarts right after `npm install`). Use `npm run dev:all` and wait for "HIIPS360 API on ...". |
| `Could not open the database at ...` | Locally, the project folder isn't writable. With `TURSO_DATABASE_URL` set, check the URL and `TURSO_AUTH_TOKEN`. |
| `Missing SESSION_SECRET` | `.env` is missing or that line is empty. See step 1. |
| Still signed in after stopping the API | Intended. The device remembers the last signed-in officer for when there's no signal. |
| `EADDRINUSE` on port 3001 or 5173 | An old server is still running, sometimes with no terminal open. On Windows, find it with `Get-NetTCPConnection -LocalPort 3001 -State Listen` and stop it with `Stop-Process -Id <OwningProcess>`. |
| Suggestions say the AI is busy or has reached today's limit | The Gemini allowance is used up (see **Gemini free tier**). The API terminal shows `Gemini quota:` with Gemini's `429 RESOURCE_EXHAUSTED`. |
| Every suggestion fails with another message | Look at the API terminal. It is usually the key, or a model name Google has retired. |
| The phone can't open the page | Check that both devices are on the same network, that the network is Private, and that you used `npm run dev:phone`. |

**Demo scenario:** create a job site, describe the work ("film shoot on a sound stage, crew rigging lights from a scaffold") and ask AI, accept the suggested sheets, open Planning to tick the checklist, open a hazard on Hazards and attach a photo, mark another one not applicable, log a hazard the sheet doesn't list, then download the findings PDF.

## Deploying

The same code runs on **Vercel** or **Railway**; pick one. Either way it needs a [Turso](https://turso.tech) database, a Gemini key and the two Turnstile keys.

| | Vercel | Railway |
|---|---|---|
| How it runs | Vercel's CDN serves the built app (`dist/`); the API is one function, `api/index.js` | One Node service (`npm start`) serves the API and the built app |
| Settings file | `vercel.json` | `railway.json` |
| `NODE_ENV` | Don't set it (`api/index.js` sets it) | `production`, required |
| Health check | Open `/api/health` yourself after a deploy | Railway checks `/api/health` before switching over |

WorkSafeBC hosts its own fork with its own accounts and keys. [Handing over to WorkSafeBC](#handing-over-to-worksafebc) has the checklist; the steps below are the detail.

### The database (Turso)

1. **Create a database.** Sign up at [turso.tech](https://turso.tech), then either use the dashboard or the CLI: `turso db create hiips360`. Pick the location nearest the host, because each request makes a few round trips to the database. Vercel's functions run in Washington, D.C. (`iad1`) unless you change the project's function region.
   On Vercel you can instead add Turso from the project's **Storage** tab (Marketplace); it creates the database and adds its variables. The app reads exactly `TURSO_DATABASE_URL` and `TURSO_AUTH_TOKEN`, so if the integration names them with a prefix, add these two with the same values.
2. **Copy its URL and a token:** `turso db show hiips360 --url` (starts with `libsql://`) and `turso db tokens create hiips360`. These are the `TURSO_DATABASE_URL` and `TURSO_AUTH_TOKEN` variables below. The token is a secret: only put it in the host's variables.
3. **Nothing else.** The API creates the tables and indexes itself the first time it starts (`server/db/schema.js`).

### Vercel

`vercel.json` holds the settings: build with `npm run build`, serve `dist/`, send `/api/*` to `api/index.js`, and answer every other path with `index.html` so the app's pages work on reload.

1. **Import the project.** In Vercel, **Add New > Project**, and import this repository (or your fork of it). The settings come from `vercel.json`; leave the build settings as they are.
2. **Variables** (**Settings > Environment Variables**):

   | Variable | Value |
   |---|---|
   | `TURSO_DATABASE_URL`, `TURSO_AUTH_TOKEN` | From [The database](#the-database-turso) |
   | `SESSION_SECRET` | A new random 64-character hex string, never one used locally |
   | `GEMINI_API_KEY` | The production Gemini key (with billing on, if officers will use it) |
   | `GEMINI_MODEL`, `GEMINI_FALLBACK_MODEL`, `GEMINI_SECOND_FALLBACK_MODEL` | Optional; the defaults are the tested models |
   | `TURNSTILE_SITE_KEY`, `TURNSTILE_SECRET_KEY` | From [The bot check](#the-bot-check-turnstile). Production only is fine: previews then run without the check, and Vercel's Deployment Protection keeps them private |

   Don't set `NODE_ENV` or `PORT`. Preview deployments use the same variables unless you scope them, so give **Preview** its own Turso database (`turso db create hiips360-preview`) to keep test data out of the real one.
3. **Deploy**, then open `https://<your-project>.vercel.app/api/health`. It should answer `{"ok":true,"db":"connected"}`. A 500 saying "The server isn't set up correctly" means a variable is missing: the function's log in Vercel names it.
4. **Your own domain** (optional): **Settings > Domains**. HTTPS is automatic, and the app needs it to install to a phone's home screen.

What's different on Vercel:
- **4.5 MB per request** on every plan ([Functions limits](https://vercel.com/docs/functions/limitations)). The app shrinks every photo to 1600 px before sending it and uploads a hazard's photos one at a time, so a request stays well under that.
- **Rate limits** (sign-in and AI) are counted in memory, so each running copy of the function counts separately and a new copy starts at zero. That's acceptable for a pilot; Vercel's firewall rate limiting would hold across copies.
- **The Hobby plan** is for personal, non-commercial use. An organization's copy needs Pro.

### Railway

`railway.json` holds the settings: build with `npm run build`, run `node scripts/db-setup.mjs` before each deploy, start with `npm start`, and check `/api/health`.

1. **The service.** In Railway, **New project > Deploy from GitHub repo**, and pick this repository (or your fork of it). Railway reads `railway.json` and the Node version from `package.json` (`engines`).
2. **Variables** (the service's **Variables** tab): the same as Vercel's above, plus `NODE_ENV` = `production` (required: without it the site has no front end and the cookie isn't Secure). Don't set `PORT`; Railway sets it.
3. **A web address.** **Settings > Networking > Generate Domain**, or add your own domain there. HTTPS is automatic.
4. **Check it.** Open `https://<your-domain>/api/health`. It should answer `{"ok":true,"db":"connected"}`.

### The bot check (Turnstile)

In the [Cloudflare dashboard](https://dash.cloudflare.com/) (a free account is enough), open **Turnstile > Add widget**, enter the site's domain as the hostname (the `vercel.app` or Railway address, and your own domain if you add one) and choose **Managed** mode. Put its site key and secret key in the host's variables. The server reads them when it starts, so there's no rebuild. Until both are set, the API logs a warning and sign-in has no bot check.

Then create an account (the check appears above the button) and walk through the demo scenario.

Every push to the connected branch deploys again. The API creates any missing tables and indexes on every start, so there is nothing to run by hand after a deploy.

### Bot check on sign-in and registration

The client's concern is bots creating accounts and spending the Gemini quota. Officers and employers are welcome to sign up, so the site stays open and the Sign in and Create an account forms carry a [Cloudflare Turnstile](https://developers.cloudflare.com/turnstile/) check instead. This replaced the earlier idea of a shared site password (B-35, decided 23/11/2026).

- **What officers see:** usually a box that ticks itself within a second or two. Cloudflare asks for a tap only when it's unsure. There's no picture puzzle, which matters with gloves on. Someone already signed in never sees it.
- **How it works:** the form gets a one-time token from Cloudflare and sends it with the email and password. `server/routes/auth.js` checks the token with Cloudflare (`server/services/captcha.js`) after the form passes validation and before any database work, so a bot never reaches the password check or creates an account. A missing or rejected token is a 400; if Cloudflare can't be reached, a 503 asks the officer to try again in a minute. The site key reaches the page from `GET /api/auth/captcha`, so both keys live on the server and the build doesn't change.
- **Keys:** `TURNSTILE_SITE_KEY` and `TURNSTILE_SECRET_KEY` ([Deploying, The bot check](#the-bot-check-turnstile)). With both unset the check is off, which is how local development, `npm test` and `npm run test:db` run.
- **Tests:** `tests/captcha.test.js` (`CAP-` IDs) covers the service and the routes with Cloudflare faked.
- **On Vercel** it works the same way, with the same two variables.

## Working on the code

- **Adding a page.** Create `src/pages/<Name>/<Name>.jsx` and `<Name>.css`, with `<div className="page-content">` as the root element. Don't use `content`: `wsbc.css` defines it for its tab panels (absolutely positioned, grey border), and it covers the header. Check a new generic class name against `wsbc.css` before using it. Add its route in `src/App.jsx`, and if it belongs in the bottom nav, an entry and an inline SVG icon in `NAV_ITEMS` in `src/components/Layout.jsx`. A fixed path under `/hazard/` must be declared before `/hazard/:id`.
- **Talking to the API.** `src/data/api.js` makes every call to `/api/jobs`, `/api/photos` and `/api/me`, and `src/auth/authService.js` every call to `/api/auth`. Only `suggestHazard.js` and `matchSheets.js` call `/api/ai`. Each throws an Error whose message is safe to show.
- **Saving.** Changes go through `JobContext` and `HazardContext`. Comments and visit notes wait for typing to pause, share one save queue, and are retried every 15 seconds if a save fails.
- **New server route.** Put `requireAuth` on it and include `req.userId` in every query, so an officer only ever reaches their own data. Size limits live in `server/db/limits.js`.
- **Gemini.** Only `server/services/gemini.js` talks to Gemini. Never import the key into `src/`: anything there ends up in the public bundle.
- **Shared files.** `src/auth/validation.js`, `src/data/sheets/catalog.js`, `src/data/sheets/sheetContent.js` and `src/data/syncSheetHazards.js` are also imported by the server and the tests, so keep them plain JavaScript with no browser or Vite features.
- **Match filename casing in imports.** Windows ignores case but Linux doesn't, so `./HomePage.css` breaks the Linux build (and CI) if the file is `Homepage.css`.
- **Check `package.json` before assuming a dependency exists.** `wsbc.css` comes from WorkSafeBC's CDN in `index.html`; Bootstrap and Dexie aren't installed.
- **Adding a protocol sheet.** Run `python scripts/extract_sheets.py sheets-pdf src/data/sheets` (needs `pdfplumber`; it copies the PDF's text word for word) and put the PDF in `public/sheets-pdf/<sheetId>.pdf`. Every JSON file in `src/data/sheets/` is loaded automatically, by the app, the Gemini sheet matching and the tests. Check its hazards and checklist on Home, Planning and Hazards: `sheetContent.js` reads the two sheet layouts we have, and a new layout may need a change there.
- **Keep the product rules in the code.** Anything the tool proposes must be editable or dismissible, sheets must be reachable without a photo, and the UI should say it is a prototype. The Hazards page records findings only and never says whether a site complies.

## Content and ownership

- **The content is WorkSafeBC's.** The tool makes existing HIIPS guidance reachable. It does not create or change it.
- **Named owner needed.** A production tool needs a business area to run it and a named owner and maintenance cycle for the content. Guidance that is quietly out of date is worse than a PDF an officer knows to check.
- **Every sheet names the type of work it covers.** That is what makes matching a photo or description to a sheet possible.

| Role | Name |
|---|---|
| Sponsor | _To be confirmed_ |
| Content owner | _To be confirmed_ |
| Prototype author | Stewart Rogers, Innovation Strategy & Services |
| Build team | BCIT Industry Sponsored Student Projects, Fall 2026 |

## How we will know whether it worked

The prototype exists to prompt a decision, not to prove a hypothesis. Three signals tell us whether it worked:

1. **The idea reads without explanation.** Officers follow the flow from work type to hazard to control to regulation unprompted. A demonstration that needs a preamble has not shown anything.
2. **Officers recognize their own work in it.** The signal that the concept holds is an officer naming a hazard they would otherwise have passed. Hearing that it only shows them what they already know is the signal that it does not.
3. **It attracts an owner.** A named sponsor or a request for a pilot is the outcome worth having. Polite enthusiasm that goes nowhere is a finding too.

## Risks and known limitations

- **The uncertainty is need, not technology.** Officers manage without this tool today, and the sheets are already written. Whether they would use a digitized version often enough, in the moments that matter, cannot be answered from a desk.
- **Most likely failure:** a tool that is useful in principle and unused in practice. If officers say it only shows them what they know, the value is in the content, not the delivery. That is worth learning early and cheaply.
- **Photo identification is uncertain.** Guidance must remain reachable without it.
- **A prototype can be mistaken for a product.** Say so plainly at every showing.
- **A convincing wrong answer would undermine the idea** in front of the people whose support it needs, so officers should review the demonstration scenarios first.
- **Cost beyond the prototype is unknown.** The student program carries the build. What a production version would cost and save cannot be estimated until the shape of the thing is known.
- **Ownership is unresolved.** See [Content and ownership](#content-and-ownership).

## Project documents

| Document | Purpose |
|---|---|
| Innovation Intake: HIIPS360 (September 2026) | The problem, value proposition, validation plan, risks and recommendation |
| Product Requirements Document (V11) | Personas, the site-visit scenario, MVP scope, and user stories by capability |
| Sample inspection report: fall protection stop-work | Example of the reasoning (observation, control, requirement) HIIPS360 supports |
| WorkSafeBC UX/UI Design System | Components, tokens and usage rules the UI must follow |
| [AUTH_BACKEND_SETUP.md](AUTH_BACKEND_SETUP.md) | Creating `.env`, running the API and its local database, and troubleshooting |

---

*HIIPS360 supports the officer's judgement and does not replace it. Prevention officers enforce the Workers Compensation Act and the OHS Regulation. This tool helps them connect what they see to the rule that governs it, and does not make that connection for them.*
