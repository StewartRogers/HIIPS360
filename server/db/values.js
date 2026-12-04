// Ids and timestamps for new rows.
import { randomBytes } from "node:crypto";

// 24 hex characters (the same shape as the MongoDB ids an earlier version used, so the app's id handling didn't change)
export const newId = () => randomBytes(12).toString("hex");
export const ID_PATTERN = /^[0-9a-f]{24}$/i;

// An ISO timestamp. Within one process each call is at least 1 ms after the last, so "most recently opened"
// never ties when two changes land in the same millisecond.
let last = 0;
export function now() {
    last = Math.max(Date.now(), last + 1);
    return new Date(last).toISOString();
}
