# Changelog

Histórico de versiones de la extensión model-router. Todas las notas
destacadas de cada release se documentan en este archivo.
El formato sigue [Keep a Changelog](https://keepachangelog.com/es/1.1.0/).

All notable changes to the model-router extension are documented here.
This file is updated automatically by `release.yml` after every GitHub
release, so its entries mirror the published release notes.

Versiones anteriores / Older releases: [CHANGELOG-history.md](CHANGELOG-history.md).

## [1.0.187] - 2026-12-08

- No pull requests recorded in the release notes.

## [1.0.186] - 2026-12-08

- No pull requests recorded in the release notes.

## [1.0.185] - 2026-12-08

- feat(server): bulk export/import of routers with selection (#750) ([#759](https://github.com/svg153/copilot-model-router/pull/759))
- feat(routers): import preview diff before confirming (#747) ([#758](https://github.com/svg153/copilot-model-router/pull/758))
- feat(server): sliding-window rate limit for token POSTs (#751) ([#756](https://github.com/svg153/copilot-model-router/pull/756))
- feat(renderer): router priority reorder with up/down buttons and persistence (#746) ([#755](https://github.com/svg153/copilot-model-router/pull/755))
- a11y(renderer): focus trap and restore in modals (#749) ([#754](https://github.com/svg153/copilot-model-router/pull/754))
- feat(server): machine error codes for guards, 404 and vendor failures (#748) ([#753](https://github.com/svg153/copilot-model-router/pull/753))
- test(e2e): dedicated error-path suite for import flows (#745) ([#752](https://github.com/svg153/copilot-model-router/pull/752))
- fix(e2e): align 403 guard assertion with machine error codes (#757)

## [1.0.184] - 2026-12-08

- chore: pin Node runtime for local dev via .nvmrc (#738) ([#740](https://github.com/svg153/copilot-model-router/pull/740))
- fix(test): quote the test glob so Node 22 runners work (#734) ([#741](https://github.com/svg153/copilot-model-router/pull/741))
- chore: refresh model data snapshot ([#614](https://github.com/svg153/copilot-model-router/pull/614))
- a11y(renderer): tablist con roving tabindex y teclado en la guía del cliente (#737) ([#742](https://github.com/svg153/copilot-model-router/pull/742))
- perf(tests): parallelize isolated test runner with bounded worker pool (#735) ([#743](https://github.com/svg153/copilot-model-router/pull/743))
- feat: per-router JSON export/import with strict validation (#736) ([#744](https://github.com/svg153/copilot-model-router/pull/744))

## [1.0.183] - 2026-12-08

- fix(core): canonicalize no colapsa referencias compartidas no-ciclicas ([#732](https://github.com/svg153/copilot-model-router/pull/732))
- test(server): acotar el scanner de SERVER_CODES a server/ + modulos compartidos ([#728](https://github.com/svg153/copilot-model-router/pull/728))
- fix(ci): document exact sse.mjs layering rule enforced by check-arch-sync ([#729](https://github.com/svg153/copilot-model-router/pull/729))
- docs: add troubleshooting guide entry to client guide ([#730](https://github.com/svg153/copilot-model-router/pull/730))
- test(e2e): cubrir la inyeccion de catalogo pre-resuelto en las rutas (#725) ([#731](https://github.com/svg153/copilot-model-router/pull/731))
- perf(core): memoize stableContextKey with WeakMap ([#733](https://github.com/svg153/copilot-model-router/pull/733))

