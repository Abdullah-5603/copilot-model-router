// Static HTML skeleton of the canvas tabs (split from renderer.mjs, issue #13).
// i18n HTML sections are defined in body-strings.mjs (issue #460).
import {
    htmlHeader,
    htmlBarTop,
    htmlNavTabs,
    htmlPanelRouting,
    htmlPanelRouters,
    htmlPanelCatalog,
    htmlPanelBench,
    htmlPanelScene,
    htmlPanelGuide,
} from "./body-strings.mjs";

export const BODY = [
    htmlHeader(),
    htmlBarTop(),
    htmlNavTabs(),
    htmlPanelRouting(),
    htmlPanelRouters(),
    htmlPanelCatalog(),
    htmlPanelBench(),
    htmlPanelScene(),
    htmlPanelGuide(),
].join("\n") + "\n";
