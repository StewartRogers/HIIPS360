// The database connection: Turso (libSQL) on a host, a local SQLite file for development.
//   TURSO_DATABASE_URL  libsql://<db>-<org>.turso.io on a host; unset locally, which uses file:hiips360.db
//   TURSO_AUTH_TOKEN    the database token (only sent to a remote URL, never to a file)
// openDb() connects and brings the tables up to date (schema.js), so a pull that changes them needs only a restart.
// Everything else imports `db` and calls get/all/run/batch on it.
import { createClient } from "@libsql/client";
import { applySchema } from "./schema.js";

export const LOCAL_DB_URL = "file:hiips360.db";

let client = null;

export function dbSettings(env = process.env) {
    const url = env.TURSO_DATABASE_URL || LOCAL_DB_URL;
    const remote = !url.startsWith("file:") && url !== ":memory:";
    return { url, authToken: remote ? env.TURSO_AUTH_TOKEN || undefined : undefined };
}

const isLocal = (url) => url.startsWith("file:") || url === ":memory:";

// Connects (once) and applies the schema. Pass settings to use another database, as the tests do.
export async function openDb(settings = dbSettings()) {
    if (client) return client;
    // A local file gets one connection. With several, one connection's read can block another's commit
    // (SQLITE_BUSY) when requests overlap. Every call on it is a short synchronous step, so nothing waits long.
    // Turso is a server and handles concurrent requests itself.
    const next = createClient(isLocal(settings.url) ? { concurrency: 1, ...settings } : settings);
    try {
        await applySchema(next);
    } catch (err) {
        next.close();
        throw err;
    }
    client = next;
    return client;
}

export function closeDb() {
    client?.close();
    client = null;
}

function current() {
    if (!client) throw new Error("The database isn't open yet: call openDb() first.");
    return client;
}

// libSQL gives BLOBs back as ArrayBuffers; the routes want Buffers
const toBuffer = (value) => (value instanceof ArrayBuffer ? Buffer.from(value) : value);
const plain = (row) => (row ? Object.fromEntries(Object.entries(row).map(([k, v]) => [k, toBuffer(v)])) : undefined);

export const db = {
    // First row, or undefined
    async get(sql, args = []) {
        const r = await current().execute({ sql, args });
        return plain(r.rows[0]);
    },
    async all(sql, args = []) {
        const r = await current().execute({ sql, args });
        return r.rows.map(plain);
    },
    // { changes }
    async run(sql, args = []) {
        const r = await current().execute({ sql, args });
        return { changes: r.rowsAffected };
    },
    // Several statements as one transaction: all of them happen or none do
    async batch(statements) {
        const results = await current().batch(statements.map(([sql, args = []]) => ({ sql, args })), "write");
        return results.map((r) => ({ changes: r.rowsAffected }));
    },
};

// A UNIQUE constraint refused the write (a duplicate email, or a job label the officer already has)
export const isUniqueError = (err) =>
    err?.code === "SQLITE_CONSTRAINT_UNIQUE" ||
    err?.extendedCode === "SQLITE_CONSTRAINT_UNIQUE" ||
    /UNIQUE constraint failed/.test(err?.message ?? "");

// A CHECK constraint (the database's own backstop in schema.js) refused the write
export const isCheckError = (err) =>
    err?.code === "SQLITE_CONSTRAINT_CHECK" ||
    err?.extendedCode === "SQLITE_CONSTRAINT_CHECK" ||
    /CHECK constraint failed/.test(err?.message ?? "");
