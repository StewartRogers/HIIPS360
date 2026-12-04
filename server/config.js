// Reads settings from the environment. `npm run api` / `npm run dev:api` load them from .env
// (copy .env.example to start). A missing required value throws with a clear message: server/index.js prints it
// and stops, and on Vercel api/index.js logs it and answers 500.

const required = ["SESSION_SECRET"];
const missing = required.filter((key) => !process.env[key]);
const isProduction = process.env.NODE_ENV === "production";

if (missing.length > 0) {
    throw new Error(`Missing ${missing.join(", ")}. Copy .env.example to .env and fill it in.`);
}
// Locally the API falls back to a SQLite file. A host must name its database, or every deploy would start empty.
if (isProduction && !process.env.TURSO_DATABASE_URL) {
    throw new Error("Missing TURSO_DATABASE_URL. Set it (and TURSO_AUTH_TOKEN) to the hosted Turso database.");
}

const config = {
    sessionSecret: process.env.SESSION_SECRET,
    port: Number(process.env.PORT) || 3001,
    isProduction,
};

export default config;
