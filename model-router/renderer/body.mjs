// Static HTML skeleton of the canvas tabs (split from renderer.mjs, issue #13).
// The i18n strings of each section live in body-strings.mjs (issue #460).
import {
    headerHtml,
    barTopHtml,
    tabsHtml,
    routingHtml,
    routersHtml,
    catalogHtml,
    benchHtml,
    sceneHtml,
    guideHtml,
} from "./body-strings.mjs";

export const BODY = `
${headerHtml()}

${barTopHtml()}

${tabsHtml()}

${routingHtml()}

${routersHtml()}

${catalogHtml()}

${benchHtml()}

${sceneHtml()}

${guideHtml()}
`;
