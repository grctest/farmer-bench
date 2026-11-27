# Stage 2: Ranking — variety-selection-farmer

## Stage verdict

Not functional for purchasable varieties (source-verified)

## Scope

`get_variety_ranking` with `crop`/`cropId`/`crop_id`, `remainingGdd` and `frostRisk`; `rankVarieties` maturity/cold-risk tradeoffs and `varietiesForCrop`; comparison with per-field stress and market information. The ranking itself consumes no field or destination state.

## Evidence chain

| Layer | Current source | Evidence label |
|---|---|---|
| Registry entry + phase | `get_variety_ranking` (`observe`, `*`, order 70) | source-verified |
| Provider schema / fallback / aliases | Fallback keys include `crop`, `crop_id`, `cropId` (common), `remainingGdd`, `frostRisk`; no `fieldId` is consumed by the handler | source-verified |
| Dispatcher validation | Non-finite GDD/frost rejected inside the handler; handler catches to `VALIDATION_ERROR` | source-verified |
| Handler | `observe.ts#get_variety_ranking` calls `rankVarieties(cropId, remainingGdd, frostRisk)` and returns `{cropId, ranking}` | source-verified |
| Engine mutation | None; `rankVarieties` is a pure sort over `VARIETIES` | source-verified |
| Scheduler / Night caller | None; on-demand read only | source-verified |
| Persisted state / invariants | Ranks are not persisted; no downstream read consumes the result | source-verified |
| Observation / alert | `get_replant_advice` publishes `remainingSeasonGdd` at a different multiplier (12/day) than the replant economics path (15/day); `frostRisk` is published by no tool | source-verified |
| Ledger / NAV / scoring | Ranking never enters settlement directly; only a planted variety effect does | source-verified |

## Positive path

With an explicit crop id, a finite non-negative `remainingGdd` and a finite `frostRisk` in `[0,1]`, `rankVarieties` discounts late maturity and cold risk and returns a sorted `VarietyChoice[]` with reasons.

## Negative / guard path

Omitting `remainingGdd` or `frostRisk` passes `NaN` into `rankVarieties`, which throws and is converted to `VALIDATION_ERROR` (H-56-2). Requesting a crop with only catalog varieties (potato, alfalfa) returns `UNKNOWN_CROP` because `varietiesForCrop` filters engine `VARIETIES` only (H-56-1). `rankCatalogVarieties` has no production caller.

## Exact source citations

- src/farmbench/tools/registry/observe.ts#observeToolEntries#get_variety_ranking
- src/farmbench/engine/varieties.ts#rankVarieties#varietiesForCrop#VARIETIES
- src/farmbench/catalog/varieties.ts#rankCatalogVarieties#varietiesForCropFromCatalog
- src/farmbench/tools/registry/observability.ts#get_replant_advice

## Evidence labels

**source-verified** for all traced rows; **historical** for the v4 `V-03`/`V-04` leads, independently re-derived. No **runtime-probed** claim.

## Stage-specific findings

- **H-56-1 (High)** — engine/catalog ranking vocabularies are disjoint and the catalog ranker is dead.
- **H-56-2 (High)** — required ranking inputs include an unpublished `frostRisk` and an inconsistent `remainingGdd`.
