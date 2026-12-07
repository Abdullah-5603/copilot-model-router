# Changelog

Histórico de versiones de la extensión model-router. Todas las notas
destacadas de cada release se documentan en este archivo.
El formato sigue [Keep a Changelog](https://keepachangelog.com/es/1.1.0/).

All notable changes to the model-router extension are documented here.
This file is updated automatically by `release.yml` after every GitHub
release, so its entries mirror the published release notes.

Versiones anteriores / Older releases: [CHANGELOG-history.md](CHANGELOG-history.md).

## [1.0.175] - 2026-12-07

- fix: correct obsolete engines comments in workflow comments (>=20 -> >=22) ([#607](https://github.com/svg153/copilot-model-router/pull/607))
- test: replace source-regex assertion with behavioral rename checks (#600) ([#608](https://github.com/svg153/copilot-model-router/pull/608))
- test: add direct unit tests for undo-commands.mjs ([#609](https://github.com/svg153/copilot-model-router/pull/609))
- test: add direct unit tests for persistence leaf modules (#602) ([#610](https://github.com/svg153/copilot-model-router/pull/610))
- test: cover run-tests.mjs NODE_ENV injection and smoke.mjs gate ([#611](https://github.com/svg153/copilot-model-router/pull/611))
- docs: document MODEL_ROUTER_DATA_OUT in configuration.md env vars table ([#612](https://github.com/svg153/copilot-model-router/pull/612))
- test(install): cover backup/restore in CI and fix cross-platform path ([#613](https://github.com/svg153/copilot-model-router/pull/613))

## [1.0.174] - 2026-12-07

- Raise coverage floors after round 18 re-measurement (#590) ([#599](https://github.com/svg153/copilot-model-router/pull/599))

## [1.0.173] - 2026-12-07

- No pull requests recorded in the release notes. See the [full diff](https://github.com/svg153/copilot-model-router/compare/v1.0.172...v1.0.173).

## [1.0.172] - 2026-12-07

- ci: add wall-time budget guard to e2e script ([#591](https://github.com/svg153/copilot-model-router/pull/591))
- test: add direct unit tests for renderer-lazy (closes #585) ([#592](https://github.com/svg153/copilot-model-router/pull/592))
- test: assert distinct initial PID in routing-conflict takeover ([#593](https://github.com/svg153/copilot-model-router/pull/593))
- docs: replace obsolete audit retry loop with audit:retry workflow ([#594](https://github.com/svg153/copilot-model-router/pull/594))
- test: add direct unit tests for core-dom and core-filter-ui ([#595](https://github.com/svg153/copilot-model-router/pull/595))
- test: cover REQUEST_TIMEOUT_ERROR / REQUEST_TIMED_OUT with injected clock ([#596](https://github.com/svg153/copilot-model-router/pull/596))
- docs: add commands table to README (bilingual, #589) ([#597](https://github.com/svg153/copilot-model-router/pull/597))
- docs(server): sync 412 conflict contract with routing-lock behavior ([#598](https://github.com/svg153/copilot-model-router/pull/598))

## [1.0.171] - 2026-12-07

- No pull requests recorded in the release notes. See the [full diff](https://github.com/svg153/copilot-model-router/compare/v1.0.170...v1.0.171).

