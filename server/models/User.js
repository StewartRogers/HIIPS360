// Officers' accounts, a row each in `users`. Emails are stored trimmed and in lower case (routes/auth.js), and the
// UNIQUE index refuses a second account for the same email even when two registrations race.
// The method names match what tests/captcha.test.js fakes: exists, create, findOne, findById.
import { db } from "../db/client.js";
import { LIMITS } from "../db/limits.js";
import { newId, now } from "../db/values.js";

const COLUMNS = "id, name, email, password_hash, recent_sheet_ids";
const RECENT_ATTEMPTS = 5;

function fromRow(row) {
    if (!row) return null;
    const user = {
        id: row.id,
        name: row.name,
        email: row.email,
        passwordHash: row.password_hash,
        recentSheetIds: JSON.parse(row.recent_sheet_ids),
    };
    // The only shape that ever leaves the API. Matches the { user } contract in src/auth/authService.js
    user.toPublic = () => ({ name: user.name, email: user.email });
    return user;
}

export default {
    async exists({ email }) {
        return Boolean(await db.get("SELECT 1 AS found FROM users WHERE email = ?", [email]));
    },

    // Throws a UNIQUE constraint error (isUniqueError in db/client.js) when the email is taken
    async create({ name, email, passwordHash }) {
        const at = now();
        const id = newId();
        await db.run(
            "INSERT INTO users (id, name, email, password_hash, recent_sheet_ids, created_at, updated_at) VALUES (?, ?, ?, ?, '[]', ?, ?)",
            [id, name, email, passwordHash, at, at],
        );
        return fromRow({ id, name, email, password_hash: passwordHash, recent_sheet_ids: "[]" });
    },

    async findOne({ email }) {
        return fromRow(await db.get(`SELECT ${COLUMNS} FROM users WHERE email = ?`, [email]));
    },

    async findById(id) {
        return fromRow(await db.get(`SELECT ${COLUMNS} FROM users WHERE id = ?`, [id]));
    },

    // Home's "Recently viewed" sheets, newest first (routes/me.js). null when there's no such user.
    async recentSheets(id) {
        const row = await db.get("SELECT recent_sheet_ids FROM users WHERE id = ?", [id]);
        return row ? JSON.parse(row.recent_sheet_ids) : null;
    },

    // Puts sheetId first, drops any older copy of it, keeps the newest LIMITS.recentSheets.
    // Written only if the list hasn't changed since it was read, so two at once can't lose one.
    async addRecentSheet(id, sheetId) {
        for (let attempt = 1; attempt <= RECENT_ATTEMPTS; attempt++) {
            const row = await db.get("SELECT recent_sheet_ids FROM users WHERE id = ?", [id]);
            if (!row) return null;
            const list = [sheetId, ...JSON.parse(row.recent_sheet_ids).filter((s) => s !== sheetId)].slice(0, LIMITS.recentSheets);
            const { changes } = await db.run(
                "UPDATE users SET recent_sheet_ids = ?, updated_at = ? WHERE id = ? AND recent_sheet_ids = ?",
                [JSON.stringify(list), now(), id, row.recent_sheet_ids],
            );
            if (changes) return list;
        }
        throw new Error("Couldn't save the recent sheets: the list kept changing.");
    },
};
