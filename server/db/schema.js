// The tables, created when the API starts (openDb in client.js) and by `npm run db:setup`. Safe to run again:
// every statement is IF NOT EXISTS, so an existing database keeps its data.
//
// A job is one row, with its hazards, checklist and sheets as JSON columns: a sheet change or a delete touches one
// row, so it can't half-happen. Photos are too big for that and get a row each.
//
// The size limits (limits.js) are checked by the API (models/Job.js checkJob and the routes), not here, so changing
// a limit needs only a restart. The CHECK constraints below are the database's own backstop for the shape: valid
// JSON of the right type, the allowed photo types, non-empty names.
import { PHOTO_TYPES } from "./limits.js";

const jsonArray = (col) => `CHECK (json_valid(${col}) AND json_type(${col}) = 'array')`;
const quoted = (list) => list.map((v) => `'${v.replace(/'/g, "''")}'`).join(", ");

export const SCHEMA = [
    `CREATE TABLE IF NOT EXISTS users (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL CHECK (length(name) > 0),
        email TEXT NOT NULL UNIQUE CHECK (length(email) > 0),
        password_hash TEXT NOT NULL,
        recent_sheet_ids TEXT NOT NULL DEFAULT '[]' ${jsonArray("recent_sheet_ids")},
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
    ) STRICT`,

    // label_key is the label in lower case: one label per officer, ignoring case (accents still count)
    `CREATE TABLE IF NOT EXISTS jobs (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL,
        label TEXT NOT NULL CHECK (length(label) > 0),
        label_key TEXT NOT NULL,
        sheet_ids TEXT NOT NULL DEFAULT '[]' ${jsonArray("sheet_ids")},
        checklist TEXT NOT NULL DEFAULT '{}' CHECK (json_valid(checklist) AND json_type(checklist) = 'object'),
        visit_notes TEXT NOT NULL DEFAULT '',
        visit_notes_updated_at TEXT,
        hazards TEXT NOT NULL DEFAULT '[]' ${jsonArray("hazards")},
        last_opened_at TEXT NOT NULL,
        finished_at TEXT,
        rev INTEGER NOT NULL DEFAULT 0 CHECK (rev >= 0),
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
    ) STRICT`,
    "CREATE UNIQUE INDEX IF NOT EXISTS jobs_user_label ON jobs (user_id, label_key)",
    // The Jobs page: my jobs, most recently opened first (the first one is the current job)
    "CREATE INDEX IF NOT EXISTS jobs_user_opened ON jobs (user_id, last_opened_at DESC)",

    `CREATE TABLE IF NOT EXISTS photos (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL,
        job_id TEXT NOT NULL,
        hazard_id TEXT NOT NULL,
        content_type TEXT NOT NULL CHECK (content_type IN (${quoted(PHOTO_TYPES)})),
        data BLOB NOT NULL,
        size INTEGER NOT NULL CHECK (size > 0 AND size = length(data)),
        created_at TEXT NOT NULL
    ) STRICT`,
    // Deleting a job (job_id) or one hazard (job_id + hazard_id) removes their photos with this index
    "CREATE INDEX IF NOT EXISTS photos_job_hazard ON photos (job_id, hazard_id)",

    // Sign-in sessions (db/sessionStore.js). expires is in milliseconds since 1970.
    `CREATE TABLE IF NOT EXISTS sessions (
        sid TEXT PRIMARY KEY,
        data TEXT NOT NULL,
        expires INTEGER NOT NULL
    ) STRICT`,
    "CREATE INDEX IF NOT EXISTS sessions_expires ON sessions (expires)",
];

export const TABLES = ["users", "jobs", "photos", "sessions"];

// Creates whatever is missing, in one transaction
export async function applySchema(client) {
    await client.batch(SCHEMA, "write");
}
