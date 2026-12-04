// The signed-in officer's own settings.
//   GET  /api/me/recent-sheets              -> { recentSheetIds }  newest first
//   POST /api/me/recent-sheets { sheetId }  -> { recentSheetIds }  moves it to the front, keeps LIMITS.recentSheets
import { Router } from "express";
import requireAuth from "../middleware/requireAuth.js";
import User from "../models/User.js";
import { sheetExists } from "../services/sheetCatalog.js";

const router = Router();
router.use(requireAuth);

router.get("/recent-sheets", async (req, res) => {
    const recentSheetIds = await User.recentSheets(req.userId);
    if (!recentSheetIds) return res.status(401).json({ error: "Not signed in." });
    res.json({ recentSheetIds });
});

router.post("/recent-sheets", async (req, res) => {
    const sheetId = req.body?.sheetId;
    if (typeof sheetId !== "string" || !sheetExists(sheetId)) return res.status(400).json({ error: "That protocol sheet doesn't exist." });
    const recentSheetIds = await User.addRecentSheet(req.userId, sheetId);
    if (!recentSheetIds) return res.status(401).json({ error: "Not signed in." });
    res.json({ recentSheetIds });
});

export default router;
