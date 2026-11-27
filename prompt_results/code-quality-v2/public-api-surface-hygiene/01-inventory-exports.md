# Step 1 — Inventory exports

This document inventories the authoritative public entry points and the `public/` facet barrels, and records the exact source locations that define the current curated surface. All line references are to the current tree.

## 1.1 Top-level entry points

- `src/farmbench/index.ts:4-14` re-exports eleven barrels: `public/catalog.ts`, `public/config.ts`, `public/core.ts`, `public/engine.ts`, `public/ops-config.ts`, `public/persistence.ts`, `public/providers.ts`, `public/runner.ts`, `public/season.ts`, `public/tools.ts`, `public/validity.ts`. It carries backlinks `[[api-barrels#API barrels#Top-level barrels]]` and `[[public-api#Public API and runtime#API surface]]` at `:1-2`.
- `src/farmbench/public-engine.ts:3-9` re-exports the seven engine facets (`engine-core`, `engine-finance`, `engine-livestock`, `engine-markets`, `engine-misc`, `engine-operations`, `engine-production`). It is the documented engine-only entry point (`lat.md/api-barrels.md:11`).
- `src/farmbench/ops-surface.ts:4-8` re-exports the five operations facets (`ops-config`, `ops-runner`, `ops-season`, `ops-tools`, `ops-validity`) for the CLI.
- `src/farmbench/public/ops.ts:3` re-exports `../ops-surface.ts` as a convenience aggregate. It is **not** re-exported by `index.ts:4-14` (confirmed by reading all eleven re-export lines) and has no importer in `src/`, `scripts/`, or `tests/` (Grep for `public/ops`/`ops-surface` returned only `index.ts:8`, `ops-surface.ts:4-8`, `public/ops.ts:3`). This matches `lat.md/api-barrels.md:29`.

## 1.2 Engine facet barrels

`src/farmbench/public/engine.ts` is the aggregate consumed by `index.ts:7`:

- `engine.ts:3-247` — `export type { ... } from '../public-engine.ts'` (243 type names, including the advisory types `AdvisorReport` at `:9`, `StandingBand` at `:222`, `StandingReport` at `:223`).
- `engine.ts:248-919` — `export { ... } from '../public-engine.ts'` (the runtime value list, ~670 names).

Both blocks source from `../public-engine.ts`; there is **no** direct `from '../engine/advisories.ts'` import in `engine.ts` (Grep for `advisorAdvice|standingRating|advisories` in `engine.ts` returns only the names inside the two `public-engine.ts` blocks at `:9,:222,:223,:274,:846`). Advisories are therefore routed through the core facet, as documented at `lat.md/api-barrels.md:17`.

The seven engine facets and their value-export anchors:

| Facet | File | Representative value lines |
|---|---|---|
| core | `public/engine-core.ts` | advisories `:3-8`; clock `:22-31`; facade `:75-81`; memory `:96-106`; tick `:203-206` |
| finance | `public/engine-finance.ts` | certifications `:7-21`; ledger `:141-148`; lender `:149-183`; programs `:202-231` |
| livestock | `public/engine-livestock.ts` | bees/livestock `:3-6`; **stress helpers `:7-17`** |
| markets | `public/engine-markets.ts` | drying `:8-25`; elevator `:30-42`; storage alias `:66-77` |
| misc | `public/engine-misc.ts` | ancillary `:4-16`; info-network `:80-92`; rule helpers `:93-105` |
| operations | `public/engine-operations.ts` | compliance `:3-19`; scheduler work orders `:187-203`; waste `:235-255` |
| production | `public/engine-production.ts` | harvest `:5-10`; phenology `:32-51`; soil-test `:63-96`; yield `:103-119` |

## 1.3 Domain and operations barrels

- `public/catalog.ts:3-140` — catalog schemas, loaders, parse functions (`loadCatalogBundle`/`hashCatalogBundle`/`buildCatalogBundle` at `:70-74`, `CROP_IDS` at `:129-132`).
- `public/core.ts:3-105` — primitives (calendar, canonical, errors, ids, money, numerics, RNG, units).
- `public/config.ts:2-8` — **logging view only**: `LogContext`, `LoggerOptions`, `StructuredLogger`, `createLogger` from `../logging.ts`. The header already states "settings and version constants live in `ops-config.ts`" (`:2`), matching `lat.md/api-barrels.md:23`.
- `public/ops-config.ts:3-9` — settings types + `loadSettings` from `../settings.ts` (`:3-8`) and version constants `ENGINE_VERSION`, `SCHEMA_VERSION`, `VERSION` from `../version.ts` (`:9`).
- `public/persistence.ts:3-44`, `public/providers.ts:3-72` — persistence and provider layers.
- Pass-through shims: `public/runner.ts:2` → `ops-runner.ts`, `public/season.ts:2` → `ops-season.ts`, `public/tools.ts:2` → `ops-tools.ts`, `public/validity.ts:2` → `ops-validity.ts`. Documented at `lat.md/api-barrels.md:23`.

## 1.4 Manifest shape

- `src/farmbench/api-manifest.json:2` `schemaVersion: 1`; `:4-1010` the sorted runtime-export name list (**1007 names**); `:1012` fingerprint `bd1cfa892b2c74e41917ae4475fcadcf417870c9254461f2056eade71731f2c6`.
- `scripts/generate-api-manifest.ts:14-22` derives the manifest exclusively from `Object.keys(await import('../src/farmbench/index.ts'))` and `canonicalHash(exports)`; `:28-43` is the `--check` branch. Types are not included.

## 1.5 Verified symbol-level reachability (fresh reads)

- Seven livestock stress helpers in `public/engine-livestock.ts:7-17` — `COLD_DANGER_WINDCHILL_C`, `coldStressIndex`, `HEAT_DANGER_THI`, `heatStressIndex`, `stressIsDangerous`, `heatFertilityFactor`, `heatIntakeFactor` — are present in `engine.ts` at `:337, :373, :538, :557, :855, :553, :554` respectively and in the manifest at `:23, :350, :80, :552, :928, :548, :549`.
- Advisory values `advisorAdvice`/`standingRating` (`engine-core.ts:8`) appear in `engine.ts:274, :846` and manifest `:228, :917`.
- Version constants `version.ts:4-8` → `ops-config.ts:9` → `index.ts:8` → manifest `:55, :163, :194`.
- `loadSettings` (`settings.ts`) → `ops-config.ts:8` → `index.ts:8` → manifest `:643`; `createLogger` (`logging.ts`) → `config.ts:8` → `index.ts:5` → manifest `:400`.
- Tool-envelope values `isFailedEnvelope`/`isSuccessfulEnvelope` → `ops-runner.ts:60-61` → `index.ts:11` → manifest `:582, :593`.

See [`01b-barrel-to-manifest-comparison.md`](01b-barrel-to-manifest-comparison.md) for the full comparison and [`findings-and-fixes.md`](findings-and-fixes.md) for proposed changes.
