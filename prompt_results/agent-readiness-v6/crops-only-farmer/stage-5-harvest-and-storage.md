# Harvest and storage — crops-only farmer

**Verdict: Fully functional for technical harvest/storage — economics unproven (CRO-01).** Evidence: source-verified (runtime not re-probed).

## Evidence matrix

| Gate / claim | Current source | Status | Evidence |
|---|---|---|---|
| Exposed | `harvest_field`, `store_grain`, `manage_storage`, `store_root_crop`, `manage_harvest` | registries live | source-verified |
| Completion | `applyCropWorkOrderCompletion:1420`, `harvestToInventory:547` | grade/moisture/dockage persisted | source-verified |
| Drying | `estimateDrying:132`, `storageCapacityAvailable` | integer lots, caps live | source-verified |
| Integrity | unit conversions, provenance, duplicate lot ids | engine-owned | source-verified |
| Night | quality changes persist | live | source-verified |

## Trace

Harvest grading/moisture/drying/storage are engine-owned with integer lots and provenance. No persona profitability claim (CRO-01).

## How to fix

Add crops-only seed drivers.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Partially functional — CRO-01 remains open in current source. Current relevant symbols: `src/farmbench/engine/drying.ts#MAX_DRYING_AIR_TEMP_C`, `src/farmbench/engine/crop-quality.ts#publishedTestWeightBandForCrop`. Historical stage analysis above is retained; no runtime probe was run.
