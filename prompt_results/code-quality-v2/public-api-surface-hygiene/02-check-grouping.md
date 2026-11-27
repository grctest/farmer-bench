# Step 2 — Check grouping

This document verifies that engine facets, domain barrels, and operations facets match the groupings documented in `lat.md/api-barrels.md`, and records the (text-only) grouping proposals in [`findings-and-fixes.md`](findings-and-fixes.md).

## 2.1 Top-level and engine facets

- `lat.md/api-barrels.md:9-11` names `index.ts`, `public-engine.ts`, `ops-surface.ts` as the two public entry points plus the engine-only surface. Source: `index.ts:4-14`, `public-engine.ts:3-9`, `ops-surface.ts:4-8`.
- `lat.md/api-barrels.md:17` lists the seven engine facets; source barrels are exactly `public/engine-{core,finance,livestock,markets,operations,production,misc}.ts`, all re-exported by `public-engine.ts:3-9` and aggregated into `index.ts` through `public/engine.ts:248-919`.
- The doc's two examples are now true in source:
  - "Advisories enter through the core facet" — `engine-core.ts:3-8` exports the three advisory types and `advisorAdvice`/`standingRating`; `engine.ts:9,222,223,274,846` now sources them from `../public-engine.ts`, not directly from `../engine/advisories.ts`.
  - "livestock stress helpers reach both the engine-only surface and the root through the livestock facet" — `engine-livestock.ts:7-17` → `public-engine.ts:5` → `engine.ts:337,373,538,553,554,557,855` → `index.ts:7` → manifest `:23,80,350,548,549,552,928`.

## 2.2 Domain barrels

- `lat.md/api-barrels.md:21-23`: `catalog.ts`, `config.ts`, `core.ts` "cover data and primitives"; `config.ts` is the logging view; settings/versions live in `ops-config.ts`. Source confirms: `public/config.ts:2-8` exports only logging symbols; `public/ops-config.ts:3-9` carries `loadSettings` + version constants.
- `persistence.ts`/`providers.ts` expose their layers (`public/persistence.ts:3-44`, `public/providers.ts:3-72`).
- `runner.ts`, `season.ts`, `tools.ts`, `validity.ts` are pass-through aliases of the ops facets (`public/runner.ts:2`, `public/season.ts:2`, `public/tools.ts:2`, `public/validity.ts:2`) — documented at `lat.md/api-barrels.md:23`.

## 2.3 Operations facets

- `lat.md/api-barrels.md:27-29`: `ops-config.ts`, `ops-runner.ts`, `ops-season.ts`, `ops-tools.ts`, `ops-validity.ts` back the CLI; `ops-config.ts` carries settings + versions; `ops.ts` is a convenience aggregate of `ops-surface.ts` not re-exported by `index.ts`. All five facets are re-exported by `ops-surface.ts:4-8`; `public/ops.ts:3` → `../ops-surface.ts`; `index.ts:4-14` has no `ops.ts` re-export.

## 2.4 Residual grouping observations

- The "Generated" label on every `public/*.ts` barrel (e.g. `engine-core.ts:2`, `engine-finance.ts:2`, `engine.ts:2`, `ops-config.ts:2`) has no in-repo generator: a Grep of `scripts/*.ts` for barrel generation found only `scripts/check-api-barrels.ts` (a read-only gate) and `scripts/generate-api-manifest.ts` (which writes only the manifest). Grouping is therefore hand-maintained; see [`findings-and-fixes.md`](findings-and-fixes.md) R-01.
- `engine-markets.ts:73` re-exports `storageDecayBu as storageLogisticsDecayBu` (distinct source module from the bare `storageDecayBu` at `:23`). Both names are valid manifest entries (`api-manifest.json:924-925`); no misplacement, but a clarifying comment proposed in the prior audit was not applied (R-04).
- `src/farmbench/README.md:11` still describes `public-engine.ts` as a "barrel consumed by `index.ts`", whereas `index.ts:7` consumes `public/engine.ts`. Documentation-only mismatch (R-03).
- No re-export was found in the wrong facet: engine values all route through `public-engine.ts` and the seven facets, and the ops/domain groupings follow the doc.
