// Corrupt-routing recovery domain (issue #861): flow 31 — the real HTTP
// end-to-end coverage for the #843 safe mode. The unit suite
// (model-router/test/routing-corrupt-startup.test.mjs) pins the persistence
// contract; this flow drives the full startup path over the wire against a
// second server booted over the shared throwaway COPILOT_HOME:
//
//   A. a truncated routing.json does not stop the server from starting, and
//      GET /routing answers 200 + no-store with a usable (default) document;
//   B. the read path never writes: routing.json keeps its corrupt bytes and no
//      routing.json.corrupt exists yet;
//   C. the first save quarantines the original bytes verbatim in
//      routing.json.corrupt and leaves a valid routing.json carrying the save;
//   D. the quarantined bytes stay readable and unchanged through a second save.
//
// The files this flow found (routing.json and its .bak) are restored byte for
// byte in a finally, so later flows see the state they expect.

import assert from "node:assert/strict";
import { readFile, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { closeServer, STUB_CATALOG } from "./helpers.mjs";

// Truncated mid-object: unparseable, but with a recognisable, non-ASCII payload
// so a byte-exact comparison would catch any re-encoding in the copy.
const CORRUPT_BYTES = Buffer.from('{"version": 1, "roles": {"plan": {"model": "ñ-corrupt', "utf8");

const readOrNull = (file) => readFile(file).catch(() => null);

async function restore(file, bytes) {
    if (bytes === null) await rm(file, { force: true });
    else await writeFile(file, bytes);
}

export async function run(ctx) {
    const { harness, startServer, artifacts } = ctx;
    const { check, report } = harness;

    const routingFile = join(artifacts, "routing.json");
    const bakFile = `${routingFile}.bak`;
    const corruptFile = `${routingFile}.corrupt`;

    report(
        "31/31 E2E de recuperación con routing.json corrupto (#861/#843): el servidor arranca, la lectura no escribe, el primer guardado cuarentena los bytes originales y deja un routing.json válido",
        await check("flow 31", async () => {
            const routingBefore = await readOrNull(routingFile);
            const bakBefore = await readOrNull(bakFile);
            const corruptBefore = await readOrNull(corruptFile);
            let entry;
            try {
                await writeFile(routingFile, CORRUPT_BYTES);
                await rm(bakFile, { force: true });
                await rm(corruptFile, { force: true });

                // Mute the once-per-process safe-mode warning: it is the expected
                // diagnostic here, not noise for the e2e output.
                const warns = [];
                const originalWarn = console.warn;
                console.warn = (...args) => warns.push(args.join(" "));
                try {
                    entry = await startServer({
                        fetchCatalog: async () => STUB_CATALOG,
                        fetchBenchmarks: async () => ({ rows: [], meta: {}, source: "none" }),
                        applySubagentSettings: async () => true,
                        logError: (error) => {
                            harness.failures.push(`unexpected server error logged (corrupt): ${error?.stack ?? error}`);
                        },
                    });

                    // A. safe-mode start: 200 + no-store + a usable document.
                    const read = await fetch(`${entry.url}routing`);
                    assert.equal(read.status, 200, `GET /routing over a corrupt file: ${read.status}`);
                    assert.equal(read.headers.get("cache-control"), "no-store", "the safe-mode read is no-store");
                    const doc = await read.json();
                    assert.ok(doc.routing?.roles && Object.keys(doc.routing.roles).length > 0, "defaults are served");

                    // B. the read path wrote nothing.
                    assert.equal(Buffer.compare(await readFile(routingFile), CORRUPT_BYTES), 0, "reading leaves the corrupt bytes untouched");
                    assert.equal(await readOrNull(corruptFile), null, "no quarantine file before the first write");

                    // C. the first save quarantines, then writes a valid file.
                    const save = await fetch(`${entry.url}routing`, {
                        method: "POST",
                        headers: { "Content-Type": "application/json", "X-Router-Token": entry.token },
                        body: JSON.stringify({ roles: { plan: { model: "custom/plan", effort: "low" } } }),
                    });
                    assert.equal(save.status, 200, `save over a corrupt file: ${save.status} ${await save.text()}`);
                    const quarantined = await readOrNull(corruptFile);
                    assert.ok(quarantined, "routing.json.corrupt exists after the first save");
                    assert.equal(Buffer.compare(quarantined, CORRUPT_BYTES), 0, "the quarantined bytes equal the original corrupt bytes");
                    const written = JSON.parse(await readFile(routingFile, "utf8"));
                    assert.equal(written.roles.plan.model, "custom/plan", "routing.json is valid and carries the save");
                    assert.equal(written.roles.plan.effort, "low", "the saved effort landed on disk");
                    const reread = await (await fetch(`${entry.url}routing`)).json();
                    assert.equal(reread.routing.roles.plan.effort, "low", "GET /routing reflects the recovered file");

                    // D. a later save does not touch the quarantined bytes.
                    const again = await fetch(`${entry.url}routing`, {
                        method: "POST",
                        headers: { "Content-Type": "application/json", "X-Router-Token": entry.token },
                        body: JSON.stringify({ roles: { plan: { model: "custom/plan", effort: "high" } } }),
                    });
                    assert.equal(again.status, 200, `second save: ${again.status}`);
                    assert.equal(Buffer.compare(await readFile(corruptFile), CORRUPT_BYTES), 0, "the quarantine copy survives later saves");
                    assert.ok(warns.some((line) => /routing\.json está dañado/.test(line)), "safe mode logged its diagnostic");
                } finally {
                    console.warn = originalWarn;
                }
            } finally {
                if (entry) await closeServer(entry);
                await restore(routingFile, routingBefore);
                await restore(bakFile, bakBefore);
                await restore(corruptFile, corruptBefore);
            }
        })
    );
}
