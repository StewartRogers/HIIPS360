// Vercel's entry point. vercel.json sends every /api/* request here; the built app (dist/) is served by Vercel's
// CDN. The Express app is built once per running copy of the function and reused for the requests it serves.
// Local development and Railway don't use this file: they run server/index.js.

// The app's production behaviour (Secure cookie, trust proxy, Gemini's raw errors hidden) on every Vercel
// deployment, previews included. Setting NODE_ENV in Vercel's dashboard instead would also skip the
// devDependencies the build needs.
process.env.NODE_ENV = "production";

let ready = null;

function getApp() {
    ready ??= (async () => {
        // Imported here so a missing variable (server/config.js) is logged and answered below
        const { openDb } = await import("../server/db/client.js");
        const { createApp } = await import("../server/app.js");
        const { captchaStartupWarning } = await import("../server/services/captcha.js");
        await openDb(); // also creates any missing tables (server/db/schema.js)
        const warning = captchaStartupWarning({ isProduction: true });
        if (warning) console.warn(warning);
        return createApp();
    })().catch((err) => {
        ready = null; // try again on the next request
        throw err;
    });
    return ready;
}

export default async function handler(req, res) {
    let app;
    try {
        app = await getApp();
    } catch (err) {
        console.error("HIIPS360 API couldn't start:", err.message);
        res.statusCode = 500;
        res.setHeader("Content-Type", "application/json");
        res.end(JSON.stringify({ error: "The server isn't set up correctly. Try again later." }));
        return;
    }
    return app(req, res);
}
