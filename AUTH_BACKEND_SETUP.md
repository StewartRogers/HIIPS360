# Auth / backend setup guide

How to get the HIIPS360 API and database running on your own machine, so sign-in works when you run the app.

There's nothing to install for the database. Locally the API keeps everything in a SQLite file, `hiips360.db` in the project folder, and creates its tables itself. A hosted copy uses [Turso](https://turso.tech), which runs the same engine (libSQL), so the code is the same in both places. The only online service you need locally is Gemini, for the AI suggestions (your own key, see the README). Deploying is covered in the README's **Deploying** section.

## What's in the repo

| Piece | Where | What it does |
|---|---|---|
| API | `server/` | Express app on port 3001: register, sign in, sign out, "who am I", job sites, hazards, photos |
| Database | `hiips360.db` (created on first start) | Stores users (passwords as bcrypt hashes only), sign-in sessions, and each officer's job sites, hazards and photos |
| Front end | `src/` | Vite on port 5173. It forwards `/api` requests to the API, so you only ever open 5173 |
| Settings | `.env` (you create it) | The session secret, and on a host the database URL and token. **Never commit it.** |

## 1. Install the prerequisites (once)

**Node.js 22.12 or newer.** Check with `node --version`. That's all.

## 2. Create your `.env` file

From the project folder:

```bash
npm install
cp .env.example .env
```

Next, generate a session secret and put it into `.env`:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Paste the output after `SESSION_SECRET=`. Your `.env` should end up looking like this, with your own random secret:

```
SESSION_SECRET=3f9c...64 hex characters...
PORT=3001
```

Notes:
- **Leave `TURSO_DATABASE_URL` unset locally.** Without it the API uses `hiips360.db`. Set it only to try a hosted Turso database from your machine.
- **Everyone uses a different secret.** Don't share yours or paste it in chat.
- `.env` and `*.db` are in `.gitignore`. If `git status` ever lists either, stop and ask before committing.
- `.env` starts with a dot, so VS Code may not show it in the file explorer. Open it with **Ctrl+P**, type `.env`, then press Enter.

## 3. Run it

```bash
npm run dev:all
```

You should see both:

```
[api] HIIPS360 API on http://localhost:3001 (database file:hiips360.db)
[web]   ➜  Local:   http://localhost:5173/
```

Open http://localhost:5173, choose **Create an account**, and you should land on the home page.

Other scripts if you need them:

| Command | Runs |
|---|---|
| `npm run dev:all` | API + front end together (normal use) |
| `npm run dev` | Front end only |
| `npm run dev:api` | API only, restarts when you edit `server/` |
| `npm run build` then `npm run preview` | Production build, needed to test the offline/PWA behaviour |
| `npm run db:setup` | Creates any missing tables and prints how many rows each has |
| `npm test`, `npm run test:db` | The tests. `test:db` uses its own throwaway database file, so your data isn't touched |

## 4. Check it worked (optional)

```bash
npm run db:setup
```

`users` should show 1 row: the account you just made. Its password is stored only as a bcrypt hash starting with `$2b$`.

To look inside the file, any SQLite browser works (for example [DB Browser for SQLite](https://sqlitebrowser.org)), or `turso db shell hiips360.db` if you have the Turso CLI.

**After pulling new changes**, run `npm install` and restart the API. It creates any new tables or indexes without touching your data.

**Changing a limit** (hazards per job, photos per hazard, text lengths): edit the number in `server/db/limits.js`, then restart the API.

**Your data stays on your computer.** The job sites and hazards you record are in your own `hiips360.db`, and nobody else sees them.

## Troubleshooting

| You see | Fix |
|---|---|
| `Missing SESSION_SECRET` when the API starts | `.env` is missing or that line is empty. Redo step 2. |
| `Could not open the database at ...` | Locally: the project folder isn't writable. With `TURSO_DATABASE_URL` set: check the URL and `TURSO_AUTH_TOKEN` (`turso db show <name> --url`, `turso db tokens create <name>`). |
| `[vite] http proxy error ... ECONNREFUSED`, or "Can't reach the HIIPS360 server" on sign-in | The API isn't running. Use `npm run dev:all`, not `npm run dev`. If you only see this in the first second after starting, the API was still starting and you can ignore it. |
| `EADDRINUSE :3001` or `:5173` | An old dev server is still running. Close the other terminal, or change `PORT` in `.env`. |
| A yellow "Couldn't reach the server, so this wasn't saved" bar under the header | The API stopped or restarted. Start it again (`npm run dev:all`), then redo the last change. |
| "Loading your job sites…" never finishes, or "Couldn't load your job sites" | Same: the API isn't running. Start it and tap Try again. |
| You're still signed in after the API was stopped | This is intentional. The app remembers the last signed-in user on the device so officers stay signed in with no signal. |

## Resetting your local data

Stop the API, delete `hiips360.db` (and any `hiips360.db-journal` next to it), and start the API again. It creates an empty database. Your browser may still show you as signed in until the first request answers 401.
