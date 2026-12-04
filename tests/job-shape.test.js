// TEST-SHAPE: the rules every job meets before it's written (server/models/Job.js jobProblems), without a database.
// tests/db/jobs-api.test.js checks the database's own CHECK constraints and the routes.
import { test } from "node:test";
import assert from "node:assert/strict";
import { checkJob, jobProblems, labelKey, toClient } from "../server/models/Job.js";
import { LIMITS } from "../server/db/limits.js";
import { SCHEMA } from "../server/db/schema.js";
import { newId } from "../server/db/values.js";

const job = (fields = {}) => ({
    id: newId(), userId: newId(), label: "Oak St.", sheetIds: [], checklist: {}, visitNotes: "", visitNotesUpdatedAt: null,
    hazards: [], lastOpenedAt: new Date().toISOString(), finishedAt: null, rev: 0, ...fields,
});
const sheetHazard = (fields = {}) => ({
    id: newId(), source: "sheet", sheetId: "cu-732044", sheetKey: "cu-732044-010", name: "Driver orientation",
    comment: "", notApplicable: false, photoIds: [], createdAt: new Date(), ...fields,
});
const officerHazard = (fields = {}) => ({
    id: newId(), source: "officer", name: "Loose ladder", comment: "", notApplicable: false, photoIds: [], createdAt: new Date(), ...fields,
});

test("SHP-01 a new job and both kinds of hazard pass", () => {
    assert.deepEqual(jobProblems(job()), []);
    assert.deepEqual(jobProblems(job({ hazards: [sheetHazard(), officerHazard()] })), []);
});

test("SHP-02 labels: required, trimmed, capped", () => {
    assert.deepEqual(jobProblems(job({ label: "" })), ["label"]);
    assert.deepEqual(jobProblems(job({ label: " Mill Rd " })), ["label"]);
    assert.deepEqual(jobProblems(job({ label: "x".repeat(LIMITS.labelChars + 1) })), ["label"]);
    assert.deepEqual(jobProblems(job({ label: "x".repeat(LIMITS.labelChars) })), []);
});

test("SHP-03 a sheet hazard needs sheetId and sheetKey; an officer's hazard has neither", () => {
    assert.ok(jobProblems(job({ hazards: [sheetHazard({ sheetKey: undefined })] })).includes("hazards.0.source"));
    assert.ok(jobProblems(job({ hazards: [officerHazard({ sheetId: "cu-732044" })] })).includes("hazards.0.source"));
    assert.ok(jobProblems(job({ hazards: [sheetHazard({ source: "ai" })] })).includes("hazards.0.source"));
});

test("SHP-04 hazard fields: text limits, types, a real id, nothing extra", () => {
    const problems = (fields) => jobProblems(job({ hazards: [officerHazard(fields)] }));
    assert.deepEqual(problems({ name: "" }), ["hazards.0.name"]);
    assert.deepEqual(problems({ name: "x".repeat(LIMITS.hazardNameChars + 1) }), ["hazards.0.name"]);
    assert.deepEqual(problems({ comment: "x".repeat(LIMITS.commentChars + 1) }), ["hazards.0.comment"]);
    assert.deepEqual(problems({ notApplicable: "yes" }), ["hazards.0.notApplicable"]);
    assert.deepEqual(problems({ id: "abc" }), ["hazards.0.id"]);
    assert.deepEqual(problems({ stage: "Arrival" }), ["hazards.0.stage"], "guidance is read from the sheet, never stored");
    assert.deepEqual(problems({ createdAt: "not a date" }), ["hazards.0.createdAt"]);
});

test("SHP-05 the hazard, photo, sheet and text limits come from limits.js", () => {
    const hazards = Array.from({ length: LIMITS.hazardsPerJob + 1 }, () => officerHazard());
    assert.deepEqual(jobProblems(job({ hazards })), ["hazards"]);
    assert.deepEqual(jobProblems(job({ hazards: hazards.slice(1) })), []);
    const photoIds = Array.from({ length: LIMITS.photosPerHazard + 1 }, newId);
    assert.deepEqual(jobProblems(job({ hazards: [officerHazard({ photoIds })] })), ["hazards.0.photoIds"]);
    assert.deepEqual(jobProblems(job({ hazards: [officerHazard({ photoIds: photoIds.slice(1) })] })), []);
    const sheetIds = Array.from({ length: LIMITS.sheetsPerJob + 1 }, (_, i) => `cu-${i}`);
    assert.deepEqual(jobProblems(job({ sheetIds })), ["sheetIds"]);
    assert.deepEqual(jobProblems(job({ visitNotes: "x".repeat(LIMITS.visitNotesChars + 1) })), ["visitNotes"]);
});

test("SHP-06 checklist answers are ready or not-applicable; pending is never stored", () => {
    assert.deepEqual(jobProblems(job({ checklist: { a: "ready", b: "not-applicable" } })), []);
    assert.deepEqual(jobProblems(job({ checklist: { a: "pending" } })), ["checklist"]);
    assert.deepEqual(jobProblems(job({ checklist: [] })), ["checklist"]);
});

test("SHP-07 finishedAt is null or a date", () => {
    assert.deepEqual(jobProblems(job({ finishedAt: "2026-10-14T20:00:00.000Z" })), []);
    assert.deepEqual(jobProblems(job({ finishedAt: "yes" })), ["finishedAt"]);
});

test("SHP-08 checkJob throws the ValidationError app.js answers with 400", () => {
    assert.throws(() => checkJob(job({ label: "" })), { name: "ValidationError" });
    assert.doesNotThrow(() => checkJob(job()));
});

test("SHP-09 what the app receives has no userId", () => {
    const out = toClient(job());
    assert.equal(out.userId, undefined);
    assert.match(out.id, /^[0-9a-f]{24}$/);
});

test("SHP-10 labels match ignoring case but not accents, like src/data/jobVisits.js", () => {
    assert.equal(labelKey("Oak ST"), labelKey("oak st"));
    assert.equal(labelKey("ÉCOLE"), labelKey("école"));
    assert.notEqual(labelKey("ecole"), labelKey("école"));
    // The same letter typed as one character or as e + accent
    assert.equal(labelKey("école"), labelKey("école"));
});

test("SHP-11 the schema has the tables and indexes the queries rely on", () => {
    const sql = SCHEMA.join("\n");
    for (const name of ["users", "jobs", "photos", "sessions"]) assert.match(sql, new RegExp(`CREATE TABLE IF NOT EXISTS ${name} `));
    assert.match(sql, /UNIQUE INDEX IF NOT EXISTS jobs_user_label ON jobs \(user_id, label_key\)/);
    assert.match(sql, /jobs_user_opened ON jobs \(user_id, last_opened_at DESC\)/);
    assert.match(sql, /photos_job_hazard ON photos \(job_id, hazard_id\)/);
});
