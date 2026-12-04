// Job sites, their hazards and their photos. Every route needs a signed-in officer, and every query includes
// that officer's userId, so another officer's job, hazard or photo answers 404 exactly like one that doesn't exist.
// Changes answer with the whole updated job ({ job }), so the app can show what was actually saved.
//
//   GET    /api/jobs                                   -> { jobs }   my jobs, most recently opened first (no hazards)
//   POST   /api/jobs                 { label }         -> { job }    201 new, or 200 when that site has a visit that
//                                                                    isn't finished (reopened). A site whose visits are
//                                                                    all finished gets a new numbered one: "Oak St (2)"
//   GET    /api/jobs/:jobId                            -> { job }
//   POST   /api/jobs/:jobId/open                       -> { job }    makes it the current job (finished ones too)
//   POST   /api/jobs/:jobId/finish                     -> { job }    finishes the inspection; 409 while anything is left
//   DELETE /api/jobs/:jobId                            -> 204        with its hazards and photos
//   PUT    /api/jobs/:jobId/sheets   { sheetIds }      -> { job }    sets the job's sheets (in order, [] clears) and syncs the hazards
//   PUT    /api/jobs/:jobId/checklist/:itemId { status } -> { job }  "pending" | "ready" | "not-applicable"
//   PUT    /api/jobs/:jobId/visit-notes { visitNotes } -> { job }
//   POST   /api/jobs/:jobId/hazards  { name, comment? } -> 201 { job, hazardId }
//   PATCH  /api/jobs/:jobId/hazards/:hazardId { comment?, notApplicable? } -> { job }
//   DELETE /api/jobs/:jobId/hazards/:hazardId          -> { job }    with its photos; officer hazards only (403 for sheet)
//   POST   /api/jobs/:jobId/hazards/:hazardId/photos (multipart, field "photos", 1 or more) -> 201 { job }
//   DELETE /api/jobs/:jobId/hazards/:hazardId/photos/:photoId -> { job }
//
// A finished inspection is read-only (FEAT-7): DELETE and every PUT, PATCH and hazard or photo POST above answer
// 423 for it and change nothing. Reading it, opening it and its photos still work.
//
// Every change is read, edit, write (changeJob below): the write only lands if the job's rev hasn't moved since the
// read and it isn't finished, so a change that lands in between (another device, a finish) is never overwritten.
// When rev has moved, the change is worked out again on the fresh copy.
import { Router } from "express";
import multer from "multer";
import requireAuth from "../middleware/requireAuth.js";
import { Jobs, toClient } from "../models/Job.js";
import Photo from "../models/Photo.js";
import { CHECKLIST_STATUSES, LIMITS, PHOTO_TYPES } from "../db/limits.js";
import { newId, now } from "../db/values.js";
import { getJobChecklist, getSheetHazards, sheetExists } from "../services/sheetCatalog.js";
import { syncSheetHazards } from "../../src/data/syncSheetHazards.js";
import { finishSummary, whatsLeft } from "../../src/data/finishCheck.js";
import { cleanLabel, planNewJob } from "../../src/data/jobVisits.js";
import { checkIds, notFound } from "./ids.js";

const ATTEMPTS = 5;

const router = Router();
router.use(requireAuth);
checkIds(router, ["jobId", "hazardId", "photoId"]);

const bad = (res, error) => res.status(400).json({ error });
const sendJob = (res, job, status = 200, extra = {}) => res.status(status).json({ job: toClient(job), ...extra });
const busy = (res) => res.status(409).json({ error: "This job is being changed somewhere else. Try again." });
const locked = (res, error = "This inspection is finished, so it can't be changed.") => res.status(423).json({ error });

// An answer a change gives instead of saving: refuse(res => ...) inside changeJob's edit
const refusal = (send) => ({ refuse: send });

// Reads the officer's job, lets `edit` change it, and saves it if nobody changed it meanwhile; otherwise starts
// again on a fresh copy. edit(job) changes the job in place and returns extra fields for the answer, or
// refusal(res => ...) to answer without saving. Resolves to true when the change was saved (and answered).
//   missing:  what a missing job reads as in the 404 ("Hazard" on the hazard routes)
//   finished: answers for a finished job instead of the 423
async function changeJob(req, res, edit, { missing = "Job", status = 200, finished = () => locked(res) } = {}) {
    for (let attempt = 1; attempt <= ATTEMPTS; attempt++) {
        const job = await Jobs.find(req.userId, req.params.jobId);
        if (!job) {
            notFound(res, missing);
            return false;
        }
        if (job.finishedAt) {
            finished(job);
            return false;
        }
        const result = edit(job);
        if (result?.refuse) {
            result.refuse(res);
            return false;
        }
        if (await Jobs.save(job)) {
            sendJob(res, job, status, result);
            return true;
        }
    }
    busy(res);
    return false;
}

const hazardIn = (job, hazardId) => job.hazards.find((h) => h.id === hazardId);

// ---------- jobs ----------

router.get("/", async (req, res) => {
    res.json({ jobs: await Jobs.list(req.userId) });
});

router.post("/", async (req, res) => {
    const label = cleanLabel(req.body?.label);
    if (!label) return bad(res, "Enter a job site name or address.");
    if (label.length > LIMITS.labelChars) return bad(res, `Keep the job site name under ${LIMITS.labelChars} characters.`);

    // Reopen the site's visit that isn't finished, or create the site (the next numbered visit when every one is
    // finished). The rule is in src/data/jobVisits.js. Two requests at once can race to insert; the unique index
    // refuses the second, and planning again finds the first.
    for (let attempt = 1; attempt <= ATTEMPTS; attempt++) {
        const plan = planNewJob(label, await Jobs.list(req.userId));
        if (plan.reopen) {
            const job = await Jobs.reopen(req.userId, plan.reopen.id);
            if (job) return sendJob(res, job);
            continue; // finished or deleted meanwhile: plan again
        }
        if (plan.create.length > LIMITS.labelChars) return bad(res, `Keep the job site name under ${LIMITS.labelChars} characters.`);
        const job = await Jobs.create(req.userId, plan.create);
        if (job) return sendJob(res, job, 201);
    }
    busy(res);
});

router.get("/:jobId", async (req, res) => {
    const job = await Jobs.find(req.userId, req.params.jobId);
    return job ? sendJob(res, job) : notFound(res, "Job");
});

router.post("/:jobId/open", async (req, res) => {
    const job = await Jobs.open(req.userId, req.params.jobId);
    return job ? sendJob(res, job) : notFound(res, "Job");
});

// Finishes the inspection (FEAT-7), for good: only once nothing is left to do (src/data/finishCheck.js).
// The check and the write use the same copy of the job (rev), so a change that lands in between is checked again.
// Finishing a job that is already finished answers it unchanged, so a retry after a lost answer does no harm.
router.post("/:jobId/finish", async (req, res) => {
    await changeJob(req, res, (job) => {
        const summary = finishSummary(job, getJobChecklist(job.sheetIds));
        if (!summary.canFinish) {
            const error = `This inspection can't be finished yet: ${whatsLeft(summary).join(" and ")}.`;
            return refusal((res) => res.status(409).json({ error }));
        }
        job.finishedAt = now();
    }, { finished: (job) => sendJob(res, job) });
});

router.delete("/:jobId", async (req, res) => {
    // The job and its photos go in one transaction
    if (await Jobs.remove(req.userId, req.params.jobId)) return res.status(204).end();
    const job = await Jobs.find(req.userId, req.params.jobId);
    return job?.finishedAt ? locked(res, "This inspection is finished, so it can't be deleted.") : notFound(res, "Job");
});

// Sets the job's sheets: add one, remove one, or clear them all. The sheet list and the synced hazards are written
// together, so they can't disagree, and a change that landed after the read makes the sync start again on it.
router.put("/:jobId/sheets", async (req, res) => {
    const asked = req.body?.sheetIds;
    if (!Array.isArray(asked)) return bad(res, "Send the job's sheets as a list.");
    if (asked.some((id) => typeof id !== "string" || !sheetExists(id))) return bad(res, "That protocol sheet doesn't exist.");
    const sheetIds = [...new Set(asked)];
    if (sheetIds.length > LIMITS.sheetsPerJob) return bad(res, `A job can have at most ${LIMITS.sheetsPerJob} protocol sheets.`);
    const sheets = sheetIds.map((sheetId) => ({ sheetId, hazards: getSheetHazards(sheetId) }));

    return changeJob(req, res, (job) => {
        const hazards = syncSheetHazards(job.hazards, { sheets, now: now() }).map((h) => (h.id ? h : { id: newId(), ...h }));
        if (hazards.length > LIMITS.hazardsPerJob) {
            return refusal((res) => bad(res, `These sheets would take the job over ${LIMITS.hazardsPerJob} hazards.`));
        }
        Object.assign(job, { sheetIds, hazards });
    });
});

router.put("/:jobId/checklist/:itemId", async (req, res) => {
    const { itemId } = req.params;
    const status = req.body?.status;
    if (status !== "pending" && !CHECKLIST_STATUSES.includes(status)) return bad(res, "Unknown checklist status.");

    // Checked against the sheets in the same copy that's written, so a sheet change in between is caught
    return changeJob(req, res, (job) => {
        if (!getJobChecklist(job.sheetIds).some((item) => item.id === itemId)) {
            return refusal((res) => bad(res, "That item isn't on this job's checklist."));
        }
        const checklist = { ...job.checklist };
        if (status === "pending") delete checklist[itemId];
        else checklist[itemId] = status;
        job.checklist = checklist;
    });
});

router.put("/:jobId/visit-notes", async (req, res) => {
    const visitNotes = req.body?.visitNotes;
    if (typeof visitNotes !== "string") return bad(res, "Visit notes must be text.");
    if (visitNotes.length > LIMITS.visitNotesChars) return bad(res, `Keep visit notes under ${LIMITS.visitNotesChars} characters.`);

    return changeJob(req, res, (job) => {
        Object.assign(job, { visitNotes, visitNotesUpdatedAt: now() });
    });
});

// ---------- hazards ----------

function checkComment(comment) {
    if (comment === undefined) return null;
    if (typeof comment !== "string") return "The comment must be text.";
    if (comment.length > LIMITS.commentChars) return `Keep the comment under ${LIMITS.commentChars} characters.`;
    return null;
}

const noHazard = refusal((res) => notFound(res, "Hazard"));

router.post("/:jobId/hazards", async (req, res) => {
    const name = typeof req.body?.name === "string" ? req.body.name.trim() : "";
    const comment = req.body?.comment ?? "";
    if (!name) return bad(res, "The hazard needs a name.");
    if (name.length > LIMITS.hazardNameChars) return bad(res, `Keep the hazard name under ${LIMITS.hazardNameChars} characters.`);
    const commentError = checkComment(comment);
    if (commentError) return bad(res, commentError);

    // Counted in the copy that's written, so the limit holds even with two requests at once
    return changeJob(req, res, (job) => {
        if (job.hazards.length >= LIMITS.hazardsPerJob) {
            return refusal((res) => bad(res, `A job can have at most ${LIMITS.hazardsPerJob} hazards.`));
        }
        const hazard = { id: newId(), source: "officer", name, comment, notApplicable: false, photoIds: [], createdAt: now() };
        job.hazards = [...job.hazards, hazard];
        return { hazardId: hazard.id };
    }, { status: 201 });
});

router.patch("/:jobId/hazards/:hazardId", async (req, res) => {
    const { comment, notApplicable } = req.body ?? {};
    const commentError = checkComment(comment);
    if (commentError) return bad(res, commentError);
    if (notApplicable !== undefined && typeof notApplicable !== "boolean") return bad(res, "notApplicable must be true or false.");
    const changes = {};
    if (comment !== undefined) changes.comment = comment;
    if (notApplicable !== undefined) changes.notApplicable = notApplicable;
    if (!Object.keys(changes).length) return bad(res, "Nothing to change.");

    return changeJob(req, res, (job) => {
        const hazard = hazardIn(job, req.params.hazardId);
        if (!hazard) return noHazard;
        Object.assign(hazard, changes);
    }, { missing: "Hazard" });
});

router.delete("/:jobId/hazards/:hazardId", async (req, res) => {
    const { jobId, hazardId } = req.params;
    const deleted = await changeJob(req, res, (job) => {
        const hazard = hazardIn(job, hazardId);
        if (!hazard) return noHazard;
        // Only officer-added hazards can be deleted; sheet hazards are marked not applicable instead
        if (hazard.source !== "officer") {
            return refusal((res) => res.status(403).json({ error: "Hazards from the protocol sheet can't be deleted. Mark it not applicable instead." }));
        }
        job.hazards = job.hazards.filter((h) => h !== hazard);
    }, { missing: "Hazard" });
    // The hazard is gone first, so a failure here leaves only photos nobody can reach, never a broken image
    if (deleted) await Photo.removeForHazard({ userId: req.userId, jobId, hazardId });
});

// ---------- photos ----------

const upload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: LIMITS.photoBytes, files: LIMITS.photosPerHazard },
    fileFilter: (req, file, cb) =>
        PHOTO_TYPES.includes(file.mimetype)
            ? cb(null, true)
            : cb(Object.assign(new Error("Unsupported photo type."), { code: "BAD_PHOTO_TYPE" })),
});

const UPLOAD_ERRORS = {
    LIMIT_FILE_SIZE: `Each photo must be under ${LIMITS.photoBytes / 1024 / 1024} MB.`,
    LIMIT_FILE_COUNT: `A hazard can have at most ${LIMITS.photosPerHazard} photos.`,
    LIMIT_UNEXPECTED_FILE: "Send the photos in the \"photos\" field.",
    BAD_PHOTO_TYPE: "Photos must be JPEG, PNG or WebP.",
};

const uploadPhotos = (req, res, next) =>
    upload.array("photos")(req, res, (err) => {
        if (!err) return next();
        if (UPLOAD_ERRORS[err.code]) return bad(res, UPLOAD_ERRORS[err.code]);
        next(err);
    });

const room = (hazard) => LIMITS.photosPerHazard - hazard.photoIds.length;

// Order matters: the photos are saved first, then their ids go on the hazard. If that second step doesn't happen
// the photos are deleted again, so the hazard never points at a photo that doesn't exist.
router.post("/:jobId/hazards/:hazardId/photos", uploadPhotos, async (req, res) => {
    const { jobId, hazardId } = req.params;
    const files = req.files ?? [];
    if (!files.length) return bad(res, "Add at least one photo.");

    const current = await Jobs.find(req.userId, jobId);
    const hazard = current && hazardIn(current, hazardId);
    if (!hazard) return notFound(res, "Hazard");
    // Checked before any photo is saved, so a finished inspection never gets a stray photo
    if (current.finishedAt) return locked(res);
    if (files.length > room(hazard)) {
        return bad(res, `A hazard can have at most ${LIMITS.photosPerHazard} photos (room for ${Math.max(room(hazard), 0)} more).`);
    }

    const ids = await Photo.insertMany({ userId: req.userId, jobId, hazardId }, files);
    let placed = false;
    try {
        // Still room, counted again in the copy that's written
        placed = await changeJob(req, res, (job) => {
            const target = hazardIn(job, hazardId);
            if (!target || ids.length > room(target)) {
                return refusal((res) => res.status(409).json({ error: "The hazard was deleted or filled up while uploading. Try again." }));
            }
            target.photoIds = [...target.photoIds, ...ids];
        }, { missing: "Hazard", status: 201 });
    } finally {
        if (!placed) await Photo.removeIds(ids);
    }
});

router.delete("/:jobId/hazards/:hazardId/photos/:photoId", async (req, res) => {
    const { jobId, hazardId, photoId } = req.params;
    // The id comes off the hazard first, so a failure here leaves an unreachable photo, never a broken image
    const saved = await changeJob(req, res, (job) => {
        const hazard = hazardIn(job, hazardId);
        if (!hazard) return noHazard;
        hazard.photoIds = hazard.photoIds.filter((id) => id !== photoId);
    }, { missing: "Hazard" });
    if (saved) await Photo.removeOne({ photoId, userId: req.userId, jobId, hazardId });
});

export default router;
