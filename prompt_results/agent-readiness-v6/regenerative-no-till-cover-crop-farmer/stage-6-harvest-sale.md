# Stage 6 - Harvest and sale

Verdict: **Fully functional**.

Goal: harvest, storage/drying and `sell_spot` carry rotation/amendment/cover effects into grade/yield/value, with lot identity, delivery gates and cash exactly once.

## Trace

| Element | Evidence | Class |
|---|---|---|
| Harvest | `harvest_field` -> harvest work order; `applyHarvestCompletion` (`src/farmbench/engine/crop-completion-harvest.ts`) mints one lot via `harvestToInventory` (`src/farmbench/engine/harvest.ts`) | source-verified |
| Quality effects | `refinedRotationQualityFactor` (`src/farmbench/engine/crop-quality.ts`), `amendmentUptakeFactor`, cover/rotation history, `harvestQualityOverlay` | source-verified |
| Grade | `harvestGrade` (moisture then test weight), `harvestGradeForCrop` (`crop-quality.ts`) | source-verified |
| Storage/drying | `store_grain`, `dry_batch` with moisture/myotoxin handling (`src/farmbench/engine/drying.ts`) |
| Sale | `sell_spot` -> `sellSpotLot` by lot id, engine grade-adjusted quote, caller price ignored | source-verified |
| Delivery gates | shared lot gates, lien guard, wet-holding/grade refusals | source-verified |
| Cash once | one ledger posting per settlement, lot consumed | source-verified |

## Gate Results

All applicable gates pass: one lot identity, one settlement, engine-owned price.

No findings at this stage.
