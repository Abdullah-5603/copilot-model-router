// Issue #460: the i18n HTML of the canvas body lives in renderer/body-strings.mjs,
// one function per section, and body.mjs only joins them. The rendered HTML is
// pinned byte-for-byte by the body.html golden (renderer-golden.test.mjs); these
// tests pin the shape of the split.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import test from "node:test";
import * as strings from "../renderer/body-strings.mjs";
import { BODY } from "../renderer/body.mjs";

const here = dirname(fileURLToPath(import.meta.url));

const ORDER = [
    "headerHtml", "barTopHtml", "tabsHtml",
    "routingHtml", "routersHtml", "catalogHtml", "benchHtml", "sceneHtml", "guideHtml",
];

test("body-strings: exporta una función por sección y BODY las une en el orden de las pestañas", () => {
    assert.deepEqual(Object.keys(strings).sort(), [...ORDER].sort());
    const joined = "\n" + ORDER.map((name) => strings[name]()).join("\n\n") + "\n";
    assert.equal(BODY, joined, "BODY is exactly the sections joined by one blank line");
});

test("body-strings: cada pestaña tiene un botón y un panel, y el panel está en su sección", () => {
    for (const tab of ["routing", "routers", "catalog", "bench", "scene", "guide"]) {
        const section = strings[`${tab}Html`]();
        assert.ok(section.startsWith(`<section class="panel" data-panel="${tab}"`), `${tab} section opens its own panel`);
        assert.equal(BODY.split(`data-panel="${tab}"`).length - 1, 1, `${tab}: one panel`);
        assert.equal(strings.tabsHtml().split(`data-tab="${tab}"`).length - 1, 1, `${tab}: one tab button`);
    }
});

test("body.mjs se queda por debajo de 80 líneas", () => {
    const lines = readFileSync(join(here, "..", "renderer", "body.mjs"), "utf8").split("\n").length;
    assert.ok(lines < 80, `body.mjs has ${lines} lines`);
});
