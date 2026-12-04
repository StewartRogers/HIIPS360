// One photo of one hazard, a row in `photos`. The job's hazard keeps the id in `photoIds`; the bytes live here so
// reading the hazard list never downloads images. user_id and job_id let the API check ownership and delete a
// job's photos at once.
import { db } from "../db/client.js";
import { newId, now } from "../db/values.js";

// Exported so tests/db can check each one uses an index
export const SQL = {
    insert: "INSERT INTO photos (id, user_id, job_id, hazard_id, content_type, data, size, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
    findMine: "SELECT id, content_type, data FROM photos WHERE id = ? AND user_id = ?",
    removeOne: "DELETE FROM photos WHERE id = ? AND user_id = ? AND job_id = ? AND hazard_id = ?",
    removeForHazard: "DELETE FROM photos WHERE job_id = ? AND hazard_id = ? AND user_id = ?",
    removeIds: (count) => `DELETE FROM photos WHERE id IN (${Array(count).fill("?").join(", ")})`,
};

export default {
    // files: [{ mimetype, buffer, size }] from multer. Saved together or not at all. Resolves to their ids.
    async insertMany({ userId, jobId, hazardId }, files) {
        const at = now();
        const rows = files.map((f) => [newId(), userId, jobId, hazardId, f.mimetype, f.buffer, f.buffer.length, at]);
        await db.batch(rows.map((args) => [SQL.insert, args]));
        return rows.map(([id]) => id);
    },

    // { id, contentType, data } if the photo is mine, otherwise null
    async findMine(userId, photoId) {
        const row = await db.get(SQL.findMine, [photoId, userId]);
        return row ? { id: row.id, contentType: row.content_type, data: row.data } : null;
    },

    async removeIds(ids) {
        if (ids.length) await db.run(SQL.removeIds(ids.length), ids);
    },

    async removeOne({ photoId, userId, jobId, hazardId }) {
        await db.run(SQL.removeOne, [photoId, userId, jobId, hazardId]);
    },

    async removeForHazard({ userId, jobId, hazardId }) {
        await db.run(SQL.removeForHazard, [jobId, hazardId, userId]);
    },
};
