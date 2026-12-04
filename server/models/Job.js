// A job site and everything recorded at it: the protocol sheets, the Planning checklist, visit notes and the hazards.
// One row in `jobs`, with the hazards embedded as JSON (a job has at most LIMITS.hazardsPerJob and every screen
// reads them together), so picking a sheet or deleting a job changes one row and can never leave half its data behind.
// Photos are too big to embed; each one is its own row in `photos` (models/Photo.js).
//
// Every change is read, edit, write: Jobs.save() writes only if `rev` hasn't moved since the read and the job
// isn't finished, and bumps rev. routes/jobs.js retries on a fresh copy when it has moved.
// Jobs is a plain object so the tests can wrap find() to slip a change in between a read and a write (DB-13b).
import { db, isUniqueError } from "../db/client.js";
import { CHECKLIST_STATUSES, LIMITS } from "../db/limits.js";
import { ID_PATTERN, newId, now } from "../db/values.js";

// Case-insensitive, accent-sensitive: "Oak St" and "oak st" are the same job site (src/data/jobVisits.js sameLabel)
export const labelKey = (label) => label.normalize("NFC").toLowerCase();

const COLUMNS = `id, user_id, label, sheet_ids, checklist, visit_notes, visit_notes_updated_at, hazards,
    last_opened_at, finished_at, rev, created_at, updated_at`;

// Exported so tests/db can check each one uses an index
export const SQL = {
    list: `SELECT id, label, sheet_ids, last_opened_at, finished_at, created_at, updated_at
        FROM jobs WHERE user_id = ? ORDER BY last_opened_at DESC`,
    find: `SELECT ${COLUMNS} FROM jobs WHERE id = ? AND user_id = ?`,
    insert: `INSERT INTO jobs (id, user_id, label, label_key, sheet_ids, checklist, visit_notes, visit_notes_updated_at,
        hazards, last_opened_at, finished_at, rev, created_at, updated_at)
        VALUES (?, ?, ?, ?, '[]', '{}', '', NULL, '[]', ?, NULL, 0, ?, ?)`,
    save: `UPDATE jobs SET sheet_ids = ?, checklist = ?, visit_notes = ?, visit_notes_updated_at = ?, hazards = ?,
        finished_at = ?, rev = rev + 1, updated_at = ?
        WHERE id = ? AND user_id = ? AND rev = ? AND finished_at IS NULL`,
    // Opening works on finished jobs too; reopening (POST /api/jobs with a label) only on open ones
    open: `UPDATE jobs SET last_opened_at = ?, rev = rev + 1, updated_at = ? WHERE id = ? AND user_id = ? RETURNING ${COLUMNS}`,
    reopen: `UPDATE jobs SET last_opened_at = ?, rev = rev + 1, updated_at = ?
        WHERE id = ? AND user_id = ? AND finished_at IS NULL RETURNING ${COLUMNS}`,
    remove: "DELETE FROM jobs WHERE id = ? AND user_id = ? AND finished_at IS NULL",
    // In the same transaction as `remove`, and only once the job is gone
    removePhotos: "DELETE FROM photos WHERE job_id = ? AND user_id = ? AND NOT EXISTS (SELECT 1 FROM jobs WHERE id = ?)",
};

function fromRow(row) {
    if (!row) return null;
    return {
        id: row.id,
        userId: row.user_id,
        label: row.label,
        sheetIds: JSON.parse(row.sheet_ids),
        checklist: JSON.parse(row.checklist),
        visitNotes: row.visit_notes,
        visitNotesUpdatedAt: row.visit_notes_updated_at ?? null,
        hazards: JSON.parse(row.hazards),
        lastOpenedAt: row.last_opened_at,
        finishedAt: row.finished_at ?? null,
        rev: Number(row.rev),
        createdAt: row.created_at,
        updatedAt: row.updated_at,
    };
}

// What the app receives: everything but userId. Dates are ISO strings once sent.
export const toClient = ({ userId, ...job }) => job; // eslint-disable-line no-unused-vars

// ---------- the shape a job must have before it's written ----------

const HAZARD_FIELDS = new Set(["id", "source", "sheetId", "sheetKey", "name", "comment", "notApplicable", "photoIds", "createdAt"]);
const isText = (value, max, min = 0) => typeof value === "string" && value.length >= min && value.length <= max;
const isDate = (value) => value instanceof Date || (typeof value === "string" && !Number.isNaN(Date.parse(value)));
const isPlainObject = (value) => value !== null && typeof value === "object" && !Array.isArray(value);

function hazardProblems(h, at) {
    if (!isPlainObject(h)) return [at];
    const problems = Object.keys(h).filter((k) => !HAZARD_FIELDS.has(k)).map((k) => `${at}.${k}`);
    if (typeof h.id !== "string" || !ID_PATTERN.test(h.id)) problems.push(`${at}.id`);
    // A sheet hazard says which sheet entry it is; a hazard the officer added doesn't
    const hasSheet = isText(h.sheetId, Infinity, 1) && isText(h.sheetKey, Infinity, 1);
    const hasNone = h.sheetId == null && h.sheetKey == null;
    if (!(h.source === "sheet" ? hasSheet : h.source === "officer" && hasNone)) problems.push(`${at}.source`);
    if (!isText(h.name, LIMITS.hazardNameChars, 1) || h.name.trim() !== h.name) problems.push(`${at}.name`);
    if (!isText(h.comment, LIMITS.commentChars)) problems.push(`${at}.comment`);
    if (typeof h.notApplicable !== "boolean") problems.push(`${at}.notApplicable`);
    const photos = h.photoIds;
    if (!Array.isArray(photos) || photos.length > LIMITS.photosPerHazard || photos.some((p) => !ID_PATTERN.test(p))) {
        problems.push(`${at}.photoIds`);
    }
    if (!isDate(h.createdAt)) problems.push(`${at}.createdAt`);
    return problems;
}

// The paths that break a rule ([] when the job is fine). The main check under every write; the database's CHECK
// constraints (db/schema.js) only cover the shape.
export function jobProblems(job) {
    const problems = [];
    if (!isText(job.label, LIMITS.labelChars, 1) || job.label.trim() !== job.label) problems.push("label");
    const sheets = job.sheetIds;
    if (!Array.isArray(sheets) || sheets.length > LIMITS.sheetsPerJob || sheets.some((s) => !isText(s, Infinity, 1))) {
        problems.push("sheetIds");
    }
    // Item id -> "ready" | "not-applicable". Missing means "To review", so "pending" is never stored.
    if (!isPlainObject(job.checklist) || Object.values(job.checklist).some((v) => !CHECKLIST_STATUSES.includes(v))) {
        problems.push("checklist");
    }
    if (!isText(job.visitNotes, LIMITS.visitNotesChars)) problems.push("visitNotes");
    if (job.visitNotesUpdatedAt != null && !isDate(job.visitNotesUpdatedAt)) problems.push("visitNotesUpdatedAt");
    if (job.finishedAt != null && !isDate(job.finishedAt)) problems.push("finishedAt");
    if (!Array.isArray(job.hazards) || job.hazards.length > LIMITS.hazardsPerJob) problems.push("hazards");
    else job.hazards.forEach((h, i) => problems.push(...hazardProblems(h, `hazards.${i}`)));
    return problems;
}

// Throws the error app.js answers with a 400
export function checkJob(job) {
    const problems = jobProblems(job);
    if (problems.length) {
        throw Object.assign(new Error(`Job breaks the data rules: ${problems.join(", ")}`), { name: "ValidationError" });
    }
}

const iso = (value) => (value == null ? null : new Date(value).toISOString());

// ---------- reading and writing ----------

export const Jobs = {
    // My jobs, most recently opened first, without hazards, checklist or notes
    async list(userId) {
        const rows = await db.all(SQL.list, [userId]);
        return rows.map((row) => ({
            id: row.id,
            label: row.label,
            sheetIds: JSON.parse(row.sheet_ids),
            lastOpenedAt: row.last_opened_at,
            finishedAt: row.finished_at ?? null,
            createdAt: row.created_at,
            updatedAt: row.updated_at,
        }));
    },

    // One of my jobs, or null (someone else's job reads as missing)
    async find(userId, jobId) {
        return fromRow(await db.get(SQL.find, [jobId, userId]));
    },

    // A new job, or null when I already have that label (in any case)
    async create(userId, label) {
        const at = now();
        const job = {
            id: newId(), userId, label, sheetIds: [], checklist: {}, visitNotes: "", visitNotesUpdatedAt: null,
            hazards: [], lastOpenedAt: at, finishedAt: null, rev: 0, createdAt: at, updatedAt: at,
        };
        checkJob(job);
        try {
            await db.run(SQL.insert, [job.id, userId, label, labelKey(label), at, at, at]);
        } catch (err) {
            if (isUniqueError(err)) return null;
            throw err;
        }
        return job;
    },

    async open(userId, jobId) {
        const at = now();
        return fromRow(await db.get(SQL.open, [at, at, jobId, userId]));
    },

    // Like open, but null when the job is finished
    async reopen(userId, jobId) {
        const at = now();
        return fromRow(await db.get(SQL.reopen, [at, at, jobId, userId]));
    },

    // Writes the edited job if nobody changed it since it was read (job.rev) and it isn't finished.
    // True when written; the job then carries its new rev and updatedAt.
    async save(job) {
        checkJob(job);
        const at = now();
        const { changes } = await db.run(SQL.save, [
            JSON.stringify(job.sheetIds),
            JSON.stringify(job.checklist),
            job.visitNotes,
            iso(job.visitNotesUpdatedAt),
            JSON.stringify(job.hazards),
            iso(job.finishedAt),
            at,
            job.id,
            job.userId,
            job.rev,
        ]);
        if (!changes) return false;
        // Through JSON so the dates are ISO strings, exactly as a later read gives them back
        Object.assign(job,JSON.parse(JSON.stringify({ ...job, rev: job.rev + 1, updatedAt: at })));
        return true;
    },

    // Deletes an open job and its photos in one transaction. False when there was no such open job.
    async remove(userId, jobId) {
        const [{ changes }] = await db.batch([
            [SQL.remove, [jobId, userId]],
            [SQL.removePhotos, [jobId, userId, jobId]],
        ]);
        return changes > 0;
    },
};
