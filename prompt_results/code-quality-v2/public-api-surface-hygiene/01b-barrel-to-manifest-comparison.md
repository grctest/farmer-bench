# Step 1b — Barrel-to-manifest comparison

This is the required barrel-to-`api-manifest.json` comparison. It was performed **statically by reading** the barrels and the committed manifest; no generator, import, or check command was executed (operator instruction; see [`06-validation.md`](06-validation.md)).

## Method

1. Enumerate every barrel that `src/farmbench/index.ts:4-14` re-exports.
2. For each barrel, list its **runtime value exports** (skip `export type { ... }` blocks and inline `type X` specifiers), because `scripts/generate-api-manifest.ts:18` builds the manifest from `Object.keys` of the runtime import of `index.ts`.
3. Compare both directions against `src/farmbench/api-manifest.json:4-1010`.
4. Separately verify the static preconditions of `scripts/check-api-barrels.ts:24-49` (engine entry-point set equality; ops-surface ⊆ root).

## Direction A — barrel values present in the manifest

All runtime value exports of every root-reachable barrel were cross-checked against the manifest list. No missing name was found. Coverage by group:

| Barrel group | Value-export source | Result |
|---|---|---|
| `catalog.ts` | `public/catalog.ts:3,4,9-14,15-23,28-32,39-46,53-57,70-74,77-83,93-104,128-139` | all present (e.g. `loadCatalogBundle` `:626`, `CROP_IDS` `:30`, `STARTING_LEASED_ACRES` `:181`) |
| `config.ts` | `public/config.ts:8` (`createLogger`) | present (`:400`) |
| `core.ts` | `public/core.ts:9-22,24-31,50-59,60-64,66-76,78-105` | all present (e.g. `CANONICAL_VERSION` `:17`, `FarmBenchError` `:77`, `uniform` `:950`) |
| `engine.ts` (= `public-engine.ts` = 7 facets) | `public/engine.ts:248-919` | all present; see detail below |
| `ops-config.ts` | `public/ops-config.ts:8-9` | present (`:643`, `:55`, `:163`, `:194`) |
| `persistence.ts` | `public/persistence.ts:4-12,14-20,26-34,36-39,41-44` | all present (e.g. `openRunStore` `:688`, `writeRunArchiveManifest` `:1005`) |
| `providers.ts` | `public/providers.ts:3-4,9,14,19-23,30,44-54,65-72` | all present (e.g. `runModelsCli` `:846`, `MockProvider` `:112`, `ProviderError` `:146`) |
| `runner.ts` → `ops-runner.ts` | `public/ops-runner.ts:8-14,23-31,36-39,41-50,56-63,...` | all present (e.g. `invokeTool` `:579`, `runLifecycleDriver` `:845`) |
| `season.ts` → `ops-season.ts` | `public/ops-season.ts:3-6,18-31,39-50,52-57,64-67,73-78` | all present (e.g. `orchestrateSeason` `:693`, `writeSeasonReport` `:1009`) |
| `tools.ts` → `ops-tools.ts` | `public/ops-tools.ts:4-8,10` | present (`:578,:993,:994,:505,:621,:189`) |
| `validity.ts` → `ops-validity.ts` | `public/ops-validity.ts:8-15,21-26,44-47` | all present (e.g. `validityReleaseReport` `:969`) |

Engine detail: every runtime value of all seven facets was matched into the `engine.ts:248-919` value block and then into the manifest. The previously missing seven livestock helpers are now covered (`engine.ts:337,373,538,553,554,557,855` ↔ manifest `:23,350,80,548,549,552,928`).

## Direction B — manifest entries traceable to a barrel

Every manifest entry maps to a runtime value export of one of the eleven root barrels. Representative anchors:

- Engine/engine-facet values dominate the list (from `engine.ts:248-919`).
- Catalog schemas/loaders (`catalog.ts`), primitives (`core.ts`), persistence (`persistence.ts`), providers (`providers.ts`), and the five ops facets (`ops-config.ts`, `ops-runner.ts`, `ops-season.ts`, `ops-tools.ts`, `ops-validity.ts`) account for the rest.
- Aliased values: `storageDecayBu` (`engine-markets.ts:23`, from `engine/drying.ts`) and `storageLogisticsDecayBu` (`engine-markets.ts:73`, alias of `engine/storage-logistics.ts#storageDecayBu`) are distinct manifest names at `:924` and `:925`.
- No manifest entry was found that could not be attributed to a barrel value export; no duplicate adjacent name was observed in the sorted list.

## Count reconciliation

- Prior audit recorded **1000** exports (fingerprint `66ec2d…`) and identified exactly seven missing livestock helpers.
- Current manifest has **1007** exports (`:4-1010`) with fingerprint `bd1cfa…` (`:1012`).
- Delta = **+7**, matching the seven livestock helpers; `lat.md/code-quality-improvements.md:33` independently records "the generated manifest pins 1007 runtime exports."
- Advisories were added to `engine-core.ts:3-8` and thus to `public-engine.ts`, but they already reached the root via `engine.ts` before the fix, so they add **0** to the root count — consistent with +7.

## Static check of `check-api-barrels.ts` preconditions

`scripts/check-api-barrels.ts:9-12` imports `index.ts`, `ops-surface.ts`, `public/engine.ts`, `public-engine.ts`; `:24-31` computes sets; `:34-49` fails on `public-engine ≠ public/engine` or `ops-surface ⊄ root`.

- Engine equality: the `engine.ts` value block (`:248-919`) was verified to contain every value of all seven facets in `public-engine.ts`; the advisory types/values are now sourced from `public-engine.ts` (`engine.ts:9,222,223,274,846`), so neither difference set (`:29-30`) is non-empty.
- Ops subset: `ops-surface.ts:4-8` re-exports exactly the five ops facets, and `index.ts:8,11-14` re-exports `ops-config.ts` plus the four pass-through shims to those same ops facets, so every ops name is present at the root.

**Conclusion:** the committed manifest is consistent with the barrels; the static comparison found no gap, stale entry, or regression. Because this is a read-only audit, command-based confirmation was intentionally not run.
