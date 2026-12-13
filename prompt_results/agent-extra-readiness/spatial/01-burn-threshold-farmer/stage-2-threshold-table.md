# Stage 2 — Threshold table

Question: read `spatialNutrientSprayThresholdTable` and compare its N, P/K and spray rows against the legacy whole-field burn triggers.

## What works

`spatialNutrientSprayThresholdTable` (`src/farmbench/engine/spatial-nutrients-spray-health.ts#spatialNutrientSprayThresholdTable`) publishes twelve rows:

| Row | Value | Scope |
| --- | --- | --- |
| N burn trigger | `soilN/totalN > 1.4` | per cell |
| N burn curve | `max(0.3, 1-(ratio-1.4)*0.25)` | per cell |
| P/K burn trigger | `soil/total > 25 && soil > 1500 kg/ha` | per cell |
| P/K burn curve | `max(0.7, 1-(ratio-25)*0.05)` | per cell |
| Liebig quality | `min(N,P,K sufficiency) × burns × fruit-set` | per cell → per-zone |
| Spray damage trigger | `deposit/labelMax > 1.5` | per cell |
| Spray damage curve | `min(0.5, prior + (over-1.5)*0.4 + largeWeedPenalty)` | per cell → per-zone mean |
| Deposit | `rate × (1+calibErr) × setupFactor × (1-driftLoss)` | per cell |
| Sub-label share | `SUB_LABEL_RATE_SHARE` of label max | per cell/zone |
| Weed ladder | small→mechanical, medium→hoe, large→herbicide | per cell |
| REI/PHI/buffers/MOA/plant-back/tank-mix | legacy magnitudes | per zone |
| q_day close | `Π Qc^sc` at Night; zone=cell-mean; field=zone-weighted | per cell → zone → field |

These magnitudes are the ones the legacy scalar path uses, because `src/farmbench/engine/crop-nutrients.ts` imports and calls the *same* `burnFactorsForSoil` (`crop-nutrients.ts:26,287`). The constants are single-sourced: `N_BURN_RATIO_TRIGGER` 1.4, `N_BURN_FLOOR` 0.3, `N_BURN_SLOPE` 0.25, `PK_BURN_RATIO_TRIGGER` 25, `PK_BURN_FLOOR` 0.7, `PK_BURN_SLOPE` 0.05, `PK_BURN_MIN_SOIL_KGHA` 1_500, `SPRAY_OVER_RATE_TRIGGER` 1.5, `SPRAY_BURN_SLOPE` 0.4, `SPRAY_DAMAGE_CAP` 0.5.

## What is broken

- The table has **no live caller**. A workspace-wide search finds it only in its defining module and `tests/unit/engine/spatial-nutrients-spray-health.test.ts`. It is not registered as a tool, not included in any observation, and not consumed by calibration or validity. It is a documentation-shaped export.
- The `legacySource` strings are self-referential for N (`crop-nutrients.ts burnFactor`) and stale for P/K (`crop-nutrients.ts phosphorusBurn/potassiumBurn` do not exist as separate functions; the scalar path now reads them from this same module's `burnFactorsForSoil`). The table therefore cannot independently prove parity with a legacy authority.

## What is correct

The numeric rows do match the shipped constants and the doc-stated magnitudes (`lat.md/engine-support.md#Zone commits and spatial health` repeats 1.4/0.3/0.25, 25×/1500 kg/ha, 1.5×/0.5 cap, 0.05 spillover cap). The P/K recalibration from the unreachable 10×/2000 kg/ha pair is documented in the constant comments and in `lat.md/spatial-internals.md#Cell nutrient and spray health`.

## Assessment

The table is a correct but unpublished mirror. Fix: either expose it through `get_crop_protection_label`/`get_grid_status` diagnostics, or delete it and cite the constants directly.

Runtime behavior: **not re-probed**.
