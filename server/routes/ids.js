// Route ids are 24 hex characters (db/values.js newId). Anything else can't be one of the officer's records,
// so it gets the same 404 as a record that belongs to someone else.
import { ID_PATTERN } from "../db/values.js";

export const notFound = (res, what) => res.status(404).json({ error: `${what} not found.` });

export function checkIds(router, names) {
    const what = { jobId: "Job", hazardId: "Hazard", photoId: "Photo" };
    for (const name of names) {
        router.param(name, (req, res, next, value) => (ID_PATTERN.test(value) ? next() : notFound(res, what[name])));
    }
}
