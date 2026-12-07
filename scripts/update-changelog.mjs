#!/usr/bin/env node
// Prepends a Keep a Changelog section for one release to CHANGELOG.md,
// converting the GitHub release-notes body (the `--generate-notes` output
// published by release.yml) into a version entry.
//
// The release workflow runs it as:
//   node scripts/update-changelog.mjs --tag "v${NEXT}" --body-file release-notes.md
// and commits the result to main with [skip ci]. model-router/test/
// update-changelog.test.mjs covers it with a lazy import so installed copies
// (install.ps1 does not copy scripts/) skip instead of failing to load.
//
// Behaviour:
//   - --body-file: path to the release body text, or "-" for stdin.
//   - --date: ISO date for the heading (defaults to today, UTC).
//   - --changelog: target file (defaults to CHANGELOG.md at the repo root).
//   - --history: where releases older than the newest KEEP_RELEASES go (defaults to
//     CHANGELOG-history.md next to the changelog).
//   - Rotation (#463): after the new section is added, CHANGELOG.md keeps only the
//     newest KEEP_RELEASES sections; the older ones move, unchanged, to the top of
//     the history file.
//   - Idempotent: if the tag already has a section, in either file, nothing is
//     written and the script prints "unchanged".

import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
// Issue #543: parser estructurado único compartido con
// scripts/generate-release-notes.mjs (sin heurísticas duplicadas).
import { parseMergedPrBullet, parseFullChangelogLine } from "./lib/merge-log.mjs";

const REPO_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const DEFAULT_CHANGELOG = resolve(REPO_ROOT, "CHANGELOG.md");
const HISTORY_FILE = "CHANGELOG-history.md";

/** Releases kept in CHANGELOG.md; older ones live in CHANGELOG-history.md. */
export const KEEP_RELEASES = 5;

const HEADER = [
    "# Changelog",
    "",
    "Histórico de versiones de la extensión model-router. Todas las notas",
    "destacadas de cada release se documentan en este archivo.",
    "El formato sigue [Keep a Changelog](https://keepachangelog.com/es/1.1.0/).",
    "",
    "All notable changes to the model-router extension are documented here.",
    "This file is updated automatically by `release.yml` after every GitHub",
    "release, so its entries mirror the published release notes.",
    "",
    `Versiones anteriores / Older releases: [${HISTORY_FILE}](${HISTORY_FILE}).`,
    "",
].join("\n");

const HISTORY_HEADER = [
    "# Changelog history",
    "",
    "Histórico de las versiones anteriores a las que recoge [CHANGELOG.md](CHANGELOG.md).",
    "`release.yml` mueve aquí, sin cambios, las secciones que salen de ese archivo.",
    "",
    "Releases older than the ones listed in [CHANGELOG.md](CHANGELOG.md). `release.yml`",
    "moves the sections that drop out of that file here, unchanged.",
    "",
    "",
].join("\n");

// New Contributors lists are not release changes; drop them.
const IGNORED_HEADING = /^##\s+New Contributors/i;

/** Normalize CRLF (Windows checkouts, gh output) to LF. */
export function normalizeEol(text) {
    return String(text).replace(/\r\n/g, "\n");
}

/**
 * Parse a GitHub release-notes body into CHANGELOG bullet lines.
 * Returns { bullets: string[], compareUrl: string | null }.
 */
export function parseReleaseBody(body) {
    const bullets = [];
    let compareUrl = null;
    let inIgnoredSection = false;
    for (const line of normalizeEol(body).split("\n")) {
        const full = parseFullChangelogLine(line);
        if (full) {
            compareUrl = full;
            continue;
        }
        if (IGNORED_HEADING.test(line)) {
            inIgnoredSection = true;
            continue;
        }
        if (/^##\s/.test(line)) inIgnoredSection = false;
        if (inIgnoredSection) continue;
        const m = parseMergedPrBullet(line);
        if (m) bullets.push(`- ${m.title} ([#${m.prNumber}](${m.url}))`);
    }
    return { bullets, compareUrl };
}

/**
 * Build the markdown section for one release: heading + bullets.
 * tag may be "v1.2.3" or "1.2.3".
 */
export function buildSection(tag, body, date) {
    const version = tag.replace(/^v/, "");
    const { bullets, compareUrl } = parseReleaseBody(body);
    const isoDate =
        date ?? new Date().toISOString().slice(0, 10);
    const lines = [`## [${version}] - ${isoDate}`, ""];
    if (bullets.length > 0) {
        lines.push(...bullets);
    } else if (compareUrl) {
        lines.push(`- No pull requests recorded in the release notes. See the [full diff](${compareUrl}).`);
    } else {
        lines.push("- No pull requests recorded in the release notes.");
    }
    lines.push("");
    return lines.join("\n") + "\n";
}

/** Split a changelog into its header (everything before the first "## [") and its sections. */
export function splitSections(text) {
    const body = normalizeEol(text);
    const first = body.search(/^## \[/m);
    if (first === -1) return { header: body, sections: [] };
    const sections = body.slice(first).split(/^(?=## \[)/m);
    return { header: body.slice(0, first), sections };
}

/**
 * Keep the newest `keep` sections in the changelog and move the rest, unchanged,
 * to the top of the history (they are newer than everything already there).
 * `historyText` may be empty: the history header is created then. The changelog
 * header gets the pointer to the history file when it lacks one.
 * Returns { changelog, history, moved }, where `moved` is how many sections left.
 */
export function rotateSections(changelogText, historyText, keep = KEEP_RELEASES) {
    const current = splitSections(changelogText);
    const kept = current.sections.slice(0, keep);
    const moved = current.sections.slice(keep);
    let header = current.header;
    if (!header.includes(HISTORY_FILE)) {
        header = header.replace(/\s*$/, "\n\n") +
            `Versiones anteriores / Older releases: [${HISTORY_FILE}](${HISTORY_FILE}).\n\n`;
    }
    const changelog = header + kept.join("");
    if (moved.length === 0) return { changelog, history: normalizeEol(historyText), moved: 0 };
    const past = splitSections(historyText || HISTORY_HEADER);
    const history = past.header + moved.join("") + past.sections.join("");
    return { changelog, history, moved: moved.length };
}

/** True when the changelog already documents this version. */
export function hasVersion(changelog, tag) {
    const version = tag.replace(/^v/, "");
    return new RegExp(`^## \\[${version.replace(/\./g, "\\.")}\\]`, "m").test(changelog);
}

/**
 * Insert the section for tag at the top of the version list (right before the
 * first existing "## [" heading), so the file stays newest-first. Idempotent:
 * returns the input unchanged when the version is already present.
 */
export function prependSection(changelog, section, tag) {
    const existing = normalizeEol(changelog);
    if (hasVersion(existing, tag)) return existing;
    const firstHeading = existing.search(/^## \[/m);
    if (firstHeading === -1) {
        return existing.replace(/\s*$/, "\n\n") + section;
    }
    return existing.slice(0, firstHeading) + section + existing.slice(firstHeading);
}

/** Create a fresh changelog (header only) if the file does not exist yet. */
export function ensureChangelog(path) {
    if (existsSync(path)) return normalizeEol(readFileSync(path, "utf8"));
    return HEADER;
}

// ── CLI ─────────────────────────────────────────────────────────────────────

const isCli = process.argv[1] &&
    import.meta.url === pathToFileURL(resolve(process.argv[1])).href;

function parseArgs(argv) {
    const opts = {};
    for (let i = 0; i < argv.length; i++) {
        const key = argv[i];
        if (key === "--body-file" || key === "--tag" || key === "--date" || key === "--changelog" || key === "--history") {
            const name = key.slice(2).replace(/-(\w)/g, (_, c) => c.toUpperCase());
            opts[name] = argv[++i];
        } else {
            throw new Error(`unknown argument: ${key}`);
        }
    }
    if (!opts.tag || !opts.bodyFile) {
        throw new Error("usage: node scripts/update-changelog.mjs --tag vX.Y.Z --body-file <path|-> [--date YYYY-MM-DD] [--changelog <path>] [--history <path>]");
    }
    if (!/^v?\d+\.\d+\.\d+$/.test(opts.tag)) {
        throw new Error(`not a release version (expected x.y.z or vx.y.z): ${opts.tag}`);
    }
    return opts;
}

if (isCli) {
    try {
        const opts = parseArgs(process.argv.slice(2));
        const body = opts.bodyFile === "-"
            ? readFileSync(0, "utf8")
            : readFileSync(opts.bodyFile, "utf8");
        const changelogPath = opts.changelog ? resolve(opts.changelog) : DEFAULT_CHANGELOG;
        const historyPath = opts.history ? resolve(opts.history) : resolve(dirname(changelogPath), HISTORY_FILE);
        const current = ensureChangelog(changelogPath);
        const past = existsSync(historyPath) ? normalizeEol(readFileSync(historyPath, "utf8")) : "";
        if (hasVersion(current, opts.tag) || hasVersion(past, opts.tag)) {
            console.log(`unchanged — ${opts.tag} already documented in ${changelogPath}`);
            process.exit(0);
        }
        const section = buildSection(opts.tag, body, opts.date);
        const rotated = rotateSections(prependSection(current, section, opts.tag), past);
        writeFileSync(changelogPath, rotated.changelog, "utf8");
        if (rotated.moved > 0) writeFileSync(historyPath, rotated.history, "utf8");
        console.log(`updated ${changelogPath} with ${opts.tag}` +
            (rotated.moved > 0 ? ` (${rotated.moved} older release(s) moved to ${historyPath})` : ""));
    } catch (error) {
        console.error(error.message);
        process.exit(1);
    }
}
