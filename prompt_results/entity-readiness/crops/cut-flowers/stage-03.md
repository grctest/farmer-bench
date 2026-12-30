# Stage 03 — Nutrition: good and bad across four cuts

## Scope

Per-cut nutrient uptake/export for bunches, split feeding, N leak via denitrification, and no silent "no N" substitution.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | pass | `fertilise_field`, `get_soil_report`, `get_nutrient_plan`-style reads (`observability.ts`); `applyCropNutrientUptake` |
| Reachable | pass | fertilizer work order via `createFertilizerWorkOrder`; rate ceilings via `FERTILIZER_MAX_RATE_LB_PER_ACRE` |
| Executed | pass | agronomy tick calls `applyCropNutrientUptake` each quarter-day with a beta CDF over elapsed GDD |
| Effective | pass | `cut_flowers` has `cropUptakeShapes` + `cropUptakeBaseline` (130 N / 60 P2O5 / 120 K2O lb/ac at 12,000 bunch/ac) and removal rates per bunch; `settleCropNutrientsAtHarvest` runs **per cut** (stand `soilNutrientUptakeKgHa` reset after each cut) |
| Observable | partial | stand uptake and soil N published; per-cut depletion is visible only via soil reads |
| Settled/durable | pass | `soilNutrientUptakeKgHa` persisted on the stand; settlement mutates `field.soil` |
| Repeatable | pass | reset after each cut re-arms uptake for the next cycle |

## Trace

| Element | Detail | Evidence class |
|---|---|---|
| Public tool/action | `fertilise_field` (`createFertilizerWorkOrder`), `get_soil_report` | source-verified |
| Schema | fertilizer order `{cropId, fieldId, productId, rateLbPerAcre, stage?}`; soil report reads N/P/K | source-verified |
| Registration | `src/farmbench/tools/registry-work-orders.ts#createFertilizerWorkOrder` | source-verified |
| Availability predicate | phase M/A/E, trafficable field, rate ceiling | source-verified |
| Handler | `applyFertilizerWorkOrder` (crop-operations) → soil pools | source-verified |
| Engine mutation | `applyCropNutrientUptake` (draw), `settleCropNutrientsAtHarvest` (export) | source-verified |
| Scheduler/Night caller | agronomy quarter-day pass (`createAgronomySystem`); `applyCropWorkOrderCompletion` for fertilizer | source-verified |
| Persisted state/invariants | `stand.soilNutrientUptakeKgHa`, `field.soil.nitrogenKgHa/nitrate/ammonium`, `nutrientMassBalance` | source-verified |
| Observation/alert | water/nitrogen stress factor in daily quality and field status; denitrification via `dailyDenitrificationLossKgHa` | source-verified |
| Ledger/NAV | fertilizer purchase posts in the input store; application posts `crop_protection`/`fertilizer` expense per ledger | source-verified |
| Exact symbols | `src/farmbench/engine/nutrient-demand.ts#cropUptakeShapes`, `#cropUptakeBaseline`, `#cumulativeBetaUptake`, `#cut_flowers` entries; `src/farmbench/engine/crop-nutrients.ts#applyCropNutrientUptake`, `#settleCropNutrientsAtHarvest`; `src/farmbench/engine/soil.ts#dailyDenitrificationLossKgHa`, `#nutrientMassBalance`; `src/farmbench/engine/nutrient-timing.ts#splitNitrogenEfficacy`, `#FERTILIZER_MAX_RATE_LB_PER_ACRE` | source-verified |

## Detail

- Good practice: split/2-stage N uses `splitNitrogenEfficacy` (0.67 single pre-plant, 1.0 two stages); `cut_flowers` beta curves `(2.8/3.2)` N spread uptake over successive bloom cycles instead of one peak; per-cut export fires from `applyFlowerHarvestCompletion` (`settleCropNutrientsAtHarvest`, `harvestedPounds = flowerBunchesToPounds(...)`, `yieldUnit: 'lb'`).
- Bad practice: a single upfront pass is penalised through `splitNitrogenEfficacy`; heavy N risks `N_BURN_RATIO_TRIGGER`; fall/wet-ground leak via `dailyDenitrificationLossKgHa`/`nutrientMassBalance`; over-application is capped by `FERTILIZER_MAX_RATE_LB_PER_ACRE`.
- `cropUptakeShapes`/`cropUptakeBaseline` throw on unknown crops rather than silently exporting zero — verified the `cut_flowers` entries exist, so no fallback fires.
- Manure setback/compliance gates are generic (`nutrition` plan); no flower-specific plan needed.

## Status

**Pass** — per-cut nutrition is live and bunch-aware. Evidence: `source-verified`; runtime not probed.
