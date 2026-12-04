// Prepares the database for HIIPS360: creates any missing tables and indexes (server/db/schema.js).
// Safe to run again at any time; existing data is kept. The API does the same when it starts.
//   npm run db:setup            the database in .env (TURSO_DATABASE_URL, or the local file hiips360.db)
import { closeDb, dbSettings, openDb } from "../server/db/client.js";
import { TABLES } from "../server/db/schema.js";

if (process.env.NODE_ENV === "production" && !process.env.TURSO_DATABASE_URL) {
    console.error("TURSO_DATABASE_URL is not set, so there's no hosted database to prepare.");
    process.exit(1);
}

const { url } = dbSettings();
let client;
try {
    client = await openDb();
} catch (err) {
    console.error(`Could not open the database at ${url}.\n${err.message}`);
    process.exit(1);
}

for (const table of TABLES) {
    const { rows } = await client.execute(`SELECT count(*) AS n FROM ${table}`);
    console.log(`  ${table}: ${rows[0].n} rows`);
}
closeDb();
console.log(`The database at ${url} is ready.`);
