// express-session's store for sign-in sessions, in the `sessions` table.
// Sign out deletes the row, so a copied cookie stops working at once (B-13). Expired rows are skipped when read,
// and cleared now and then when sessions are saved.
import session from "express-session";
import { db } from "./client.js";

const DAY_MS = 24 * 60 * 60 * 1000;
const CLEANUP_EVERY = 50; // saves

// Wraps a promise for express-session's callback style
const done = (promise, cb = () => {}) => promise.then((value) => cb(null, value), (err) => cb(err));

export class SqlSessionStore extends session.Store {
    constructor({ ttlMs }) {
        super();
        this.ttlMs = ttlMs;
        this.saves = 0;
    }

    expiresAt(sess) {
        const expires = sess?.cookie?.expires;
        return expires ? new Date(expires).getTime() : Date.now() + this.ttlMs;
    }

    get(sid, cb) {
        done(
            db.get("SELECT data FROM sessions WHERE sid = ? AND expires > ?", [sid, Date.now()])
                .then((row) => (row ? JSON.parse(row.data) : null)),
            cb,
        );
    }

    set(sid, sess, cb) {
        const work = db.run(
            `INSERT INTO sessions (sid, data, expires) VALUES (?, ?, ?)
             ON CONFLICT (sid) DO UPDATE SET data = excluded.data, expires = excluded.expires`,
            [sid, JSON.stringify(sess), this.expiresAt(sess)],
        ).then(() => {
            if (++this.saves % CLEANUP_EVERY === 0) return db.run("DELETE FROM sessions WHERE expires <= ?", [Date.now()]);
        });
        done(work.then(() => undefined), cb);
    }

    destroy(sid, cb) {
        done(db.run("DELETE FROM sessions WHERE sid = ?", [sid]).then(() => undefined), cb);
    }

    // Called on requests that don't change the session. Moves the expiry along at most once a day, so reading
    // pages doesn't write to the database every time.
    touch(sid, sess, cb) {
        const expires = this.expiresAt(sess);
        done(
            db.run("UPDATE sessions SET expires = ? WHERE sid = ? AND expires < ?", [expires, sid, expires - DAY_MS])
                .then(() => undefined),
            cb,
        );
    }
}
