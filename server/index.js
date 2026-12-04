// API entry point for a long-running server: local development (`npm run dev:api`, `npm run api`) and Railway
// (`npm start`). Vercel doesn't use this file; it runs api/index.js.
let config, openDb, dbSettings, createApp, captchaStartupWarning;
try {
    ({ default: config } = await import("./config.js"));
    ({ openDb, dbSettings } = await import("./db/client.js"));
    ({ createApp } = await import("./app.js"));
    ({ captchaStartupWarning } = await import("./services/captcha.js"));
} catch (err) {
    console.error(err.message);
    process.exit(1);
}

// Connects and creates any missing tables and indexes (db/schema.js) before the first request,
// so a pull that changes them needs only a restart.
const { url } = dbSettings();
try {
    await openDb();
} catch (err) {
    // The URL never carries the token (TURSO_AUTH_TOKEN), so it's safe in the host's logs
    console.error(`Could not open the database at ${url}.`);
    console.error(err.message);
    process.exit(1);
}

const captchaWarning = captchaStartupWarning({ isProduction: config.isProduction });
if (captchaWarning) console.warn(captchaWarning);

createApp().listen(config.port, () => {
    console.log(`HIIPS360 API on http://localhost:${config.port} (database ${url})`);
});
