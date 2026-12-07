// Issue #495: every environment variable the router reads goes through
// routing/env.mjs. These tests pass a plain object as `env`, so they never touch
// the real process.env.
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { dirname, join, sep } from "node:path";
import { homedir } from "node:os";
import { fileURLToPath } from "node:url";
import test from "node:test";
import {
    ENV_SCHEMA,
    copilotHome,
    debugStackEnabled,
    envProblems,
    externalProviderId,
    externalProviderLabel,
    fsInjectionEnabled,
    fsyncEnabled,
    profileStartupEnabled,
    readEnv,
    resetEnvWarningsForTests,
    tmpGcMs,
    warnEnvProblems,
} from "../routing/env.mjs";

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), "..", "..");

test("env: sin variables usa los defaults explícitos", () => {
    assert.equal(copilotHome({}), join(homedir(), ".copilot"));
    assert.equal(externalProviderId({}), "");
    assert.equal(externalProviderLabel({}), "");
    assert.equal(debugStackEnabled({}), false);
    assert.equal(profileStartupEnabled({}), false);
    assert.equal(fsInjectionEnabled({}), false);
    assert.equal(fsyncEnabled({}), false);
    assert.ok(Number.isNaN(tmpGcMs({})));
});

test("env: una variable vacía cuenta como ausente", () => {
    assert.equal(copilotHome({ COPILOT_HOME: "" }), join(homedir(), ".copilot"));
});

test("env: las variables definidas se leen tal cual", () => {
    assert.equal(copilotHome({ COPILOT_HOME: "/x/home" }), "/x/home");
    assert.equal(externalProviderId({ MODEL_ROUTER_PROVIDER_ID: "abc" }), "abc");
    assert.equal(externalProviderLabel({ MODEL_ROUTER_PROVIDER_LABEL: "Mi proveedor" }), "Mi proveedor");
    assert.equal(debugStackEnabled({ MODEL_ROUTER_DEBUG_STACK: "1" }), true);
    assert.equal(debugStackEnabled({ MODEL_ROUTER_DEBUG_STACK: "true" }), false);
    assert.equal(profileStartupEnabled({ COPILOT_ROUTER_PROFILE_STARTUP: "1" }), true);
    assert.equal(tmpGcMs({ COPILOT_ROUTER_TMP_GC_MS: "250" }), 250);
});

test("env: los seams de test exigen la bandera y NODE_ENV=test", () => {
    assert.equal(fsInjectionEnabled({ COPILOT_ROUTER_FS_INJECTION: "1" }), false);
    assert.equal(fsInjectionEnabled({ COPILOT_ROUTER_FS_INJECTION: "1", NODE_ENV: "test" }), true);
    assert.equal(fsyncEnabled({ COPILOT_ROUTER_FSYNC: "1" }), false);
    assert.equal(fsyncEnabled({ COPILOT_ROUTER_FSYNC: "1", NODE_ENV: "production" }), false);
    assert.equal(fsyncEnabled({ COPILOT_ROUTER_FSYNC: "1", NODE_ENV: "test" }), true);
});

test("env: readEnv rechaza una variable que no está en el schema", () => {
    assert.throws(() => readEnv("NOT_IN_SCHEMA", {}), /not in ENV_SCHEMA/);
});

test("env: falta COPILOT_HOME (crítica) → hay un aviso; definida → ninguno", () => {
    const missing = envProblems({});
    assert.equal(missing.length, 1);
    assert.match(missing[0], /COPILOT_HOME is not set/);
    assert.deepEqual(envProblems({ COPILOT_HOME: "/x/home" }), []);
    assert.equal(ENV_SCHEMA.COPILOT_HOME.critical, true);
});

test("env: COPILOT_ROUTER_TMP_GC_MS inválido avisa; válido o ausente no", () => {
    const home = { COPILOT_HOME: "/x/home" };
    assert.equal(envProblems({ ...home, COPILOT_ROUTER_TMP_GC_MS: "abc" }).length, 1);
    assert.equal(envProblems({ ...home, COPILOT_ROUTER_TMP_GC_MS: "-5" }).length, 1);
    assert.deepEqual(envProblems({ ...home, COPILOT_ROUTER_TMP_GC_MS: "0" }), []);
    assert.deepEqual(envProblems({ ...home, COPILOT_ROUTER_TMP_GC_MS: "" }), []);
});

test("env: warnEnvProblems avisa una sola vez por proceso", () => {
    resetEnvWarningsForTests();
    const lines = [];
    const warn = (line) => lines.push(line);
    warnEnvProblems({ env: {}, warn });
    warnEnvProblems({ env: {}, warn });
    assert.equal(lines.length, 1);
    assert.match(lines[0], /^\[model-router\] COPILOT_HOME is not set/);
    resetEnvWarningsForTests();
});

test("env: ningún fichero de model-router/ fuera de test/ lee process.env salvo routing/env.mjs", () => {
    const root = join(repoRoot, "model-router");
    const offenders = readdirSync(root, { recursive: true })
        .map((file) => file.split(sep).join("/"))
        .filter((file) => file.endsWith(".mjs") && !file.startsWith("test/") && !file.startsWith("vendor/"))
        .filter((file) => file !== "routing/env.mjs")
        .filter((file) => /process\.env/.test(readFileSync(join(root, file), "utf8")));
    assert.deepEqual(offenders, []);
});
