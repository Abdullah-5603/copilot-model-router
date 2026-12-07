// Central place for every environment variable the router reads (issue #495).
//
// Nothing else under model-router/ touches `process.env`: each variable has one
// entry in ENV_SCHEMA (default, whether it is critical, what it does) and one
// accessor below. The accessors read the environment when they are called, not
// when this module loads, so tests and scripts can flip a variable between calls.
// The values that were module-level constants (COPILOT_HOME, the external provider
// id and label) are still computed once, in routing/constants.mjs.

import { join } from "node:path";
import { homedir } from "node:os";

export const PROFILE_FLAG = "COPILOT_ROUTER_PROFILE_STARTUP";

/**
 * Every variable the router reads. `critical` ones get a warning (see
 * warnMissingCriticalEnv) when they are unset and the default is used.
 */
export const ENV_SCHEMA = Object.freeze({
    COPILOT_HOME: {
        critical: true,
        default: () => join(homedir(), ".copilot"),
        description: "Copilot home directory; routing.json and routers/ live under it.",
    },
    MODEL_ROUTER_PROVIDER_ID: {
        critical: false,
        default: () => "",
        description: "Default external (BYOK) provider id.",
    },
    MODEL_ROUTER_PROVIDER_LABEL: {
        critical: false,
        default: () => "",
        description: "Display name for the default external provider.",
    },
    MODEL_ROUTER_DEBUG_STACK: {
        critical: false,
        default: () => "",
        description: '"1" keeps full stack traces in the local error log.',
    },
    [PROFILE_FLAG]: {
        critical: false,
        default: () => "",
        description: '"1" turns on startup profiling.',
    },
    COPILOT_ROUTER_TMP_GC_MS: {
        critical: false,
        default: () => "",
        description: "Minimum age in ms before an orphaned .tmp file is collected.",
    },
    COPILOT_ROUTER_FS_INJECTION: {
        critical: false,
        default: () => "",
        description: 'Test seam: "1" (with NODE_ENV=test) arms fs fault injection.',
    },
    COPILOT_ROUTER_FSYNC: {
        critical: false,
        default: () => "",
        description: 'Test seam: "1" (with NODE_ENV=test) fsyncs atomic writes.',
    },
    NODE_ENV: {
        critical: false,
        default: () => "",
        description: 'Only "test" matters: it arms the two test seams above.',
    },
});

/** The value of `name`, or the schema default when it is unset or empty. */
export function readEnv(name, env = process.env) {
    const entry = ENV_SCHEMA[name];
    if (!entry) throw new Error(`routing/env: ${name} is not in ENV_SCHEMA`);
    return env[name] || entry.default();
}

export function copilotHome(env = process.env) {
    return readEnv("COPILOT_HOME", env);
}

export function externalProviderId(env = process.env) {
    return readEnv("MODEL_ROUTER_PROVIDER_ID", env);
}

export function externalProviderLabel(env = process.env) {
    return readEnv("MODEL_ROUTER_PROVIDER_LABEL", env);
}

/** True when MODEL_ROUTER_DEBUG_STACK=1: the error log keeps full stacks. */
export function debugStackEnabled(env = process.env) {
    return env.MODEL_ROUTER_DEBUG_STACK === "1";
}

/** True when COPILOT_ROUTER_PROFILE_STARTUP=1. */
export function profileStartupEnabled(env = process.env) {
    return env[PROFILE_FLAG] === "1";
}

/** Raw COPILOT_ROUTER_TMP_GC_MS as a number: NaN when unset or not numeric. */
export function tmpGcMs(env = process.env) {
    return Number(env.COPILOT_ROUTER_TMP_GC_MS);
}

/** Fault-injection seam: needs the flag and NODE_ENV=test. */
export function fsInjectionEnabled(env = process.env) {
    return env.COPILOT_ROUTER_FS_INJECTION === "1" && env.NODE_ENV === "test";
}

/** fsync seam: needs the flag and NODE_ENV=test. */
export function fsyncEnabled(env = process.env) {
    return env.COPILOT_ROUTER_FSYNC === "1" && env.NODE_ENV === "test";
}

/**
 * Messages for the problems in `env`: a critical variable that is unset, and
 * COPILOT_ROUTER_TMP_GC_MS when it is set to something that is not a
 * non-negative number (it silently falls back to the default).
 */
export function envProblems(env = process.env) {
    const problems = [];
    for (const [name, entry] of Object.entries(ENV_SCHEMA)) {
        if (entry.critical && !env[name]) {
            problems.push(`${name} is not set; using ${entry.default()}. ${entry.description}`);
        }
    }
    const raw = env.COPILOT_ROUTER_TMP_GC_MS;
    if (raw !== undefined && raw !== "") {
        const n = Number(raw);
        if (!Number.isFinite(n) || n < 0) {
            problems.push(`COPILOT_ROUTER_TMP_GC_MS=${raw} is not a non-negative number; using the default.`);
        }
    }
    return problems;
}

let warned = false;

/**
 * Print each problem from envProblems once per process, through `warn`
 * (console.warn by default, like the router's other startup warnings).
 * Returns the problems found.
 */
export function warnEnvProblems({ env = process.env, warn = console.warn } = {}) {
    const problems = envProblems(env);
    if (warned) return problems;
    warned = true;
    for (const problem of problems) warn(`[model-router] ${problem}`);
    return problems;
}

/** Test hook: lets a test see the once-per-process warning again. */
export function resetEnvWarningsForTests() {
    warned = false;
}
