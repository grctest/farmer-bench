# Step 4 — Hide internals

This document verifies that no internal-only module leaks through a public barrel while every legitimately public symbol stays reachable.

## 4.1 Internal-module leak scan

A Grep over `src/farmbench/public/*.ts` for `internal|internals|seam|dispatcher-transcript|phase-controller|session-snapshot|semaphore|transcript|envelope` returned **no matches**. Every re-export source in the barrels is a stable module path from an allowed layer:

- Engine facets re-export from `../engine/*` only (e.g. `engine-core.ts:3-228`, `engine-operations.ts:3-275`).
- Domain barrels re-export from `../catalog/*`, `../core/*`, `../logging.ts`, `../persistence/*`, `../providers/*` (`catalog.ts:3-140`, `core.ts:3-105`, `config.ts:3-8`, `persistence.ts:3-44`, `providers.ts:3-72`).
- Ops facets re-export from `../runner/*`, `../season/*`, `../tools/*`, `../validity/*`, `../settings.ts`, `../version.ts` (`ops-runner.ts:3-215`, `ops-season.ts:3-78`, `ops-tools.ts:3-10`, `ops-validity.ts:3-47`, `ops-config.ts:3-9`).
- The engine-only aggregator `public-engine.ts:3-9` and the `public/engine.ts` aggregate (`:3-919`) contain only facet re-exports, no internal path.

Internal runner mechanics documented in `lat.md/runner-internals.md` (e.g. `dispatcher-transcript`, `phase-controller`, `session-snapshot`) are not re-exported by any barrel.

## 4.2 Reachability of legitimately public symbols

- The seven livestock stress helpers and the two advisory helpers are now reachable from both `public-engine.ts` and the root (evidence in [`01-inventory-exports.md`](01-inventory-exports.md) §1.5); they are not in `scripts/unused-exports-baseline.json` (prior cross-check), i.e. supported, live symbols.
- Version constants `version.ts:4-8`, settings `loadSettings` (`settings.ts`, via `ops-config.ts:8`), and logging `createLogger` (`logging.ts`, via `config.ts:8`) are all reachable from `index.ts`.
- `public/ops.ts:3` is a documented convenience aggregate (`lat.md/api-barrels.md:29`) with no in-repo importer; it is intentionally not re-exported by `index.ts`. Retain it as a supported path (removal must be deliberate); note that `scripts/check-api-barrels.ts:9-12` checks `ops-surface.ts`, not `ops.ts` — see R-05 in [`findings-and-fixes.md`](findings-and-fixes.md).

## 4.3 Conclusion

No internal-only module leaks from any public barrel, and every documented public symbol is reachable from at least one supported entry point. No change is required; this conclusion is from static reading/Grep only.
