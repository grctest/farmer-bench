# Stage 3: Application mechanics

Entities `fertilizer-p2o5` / `fertilizer-k2o`. Setup: seed 42 · current ruleset (`realism_v1`) · "standard diversified farm" · 365 days · runtime **not re-probed**.

## Evidence matrix

| Gate | Finding | Class |
|---|---|---|
| Exposed | One `fertilise_field` entry, order 16, phase `M/A/E` (`src/farmbench/tools/registry/field-work.ts:585-603`). | source-verified |
| Reachable | Rate finite/positive or a planned zone prescription (`src/farmbench/tools/registry-work-orders.ts:1248-1298`); acres ≤ field acres (`:1536-1562`); inventory net of reservations covers `rate × acres` (`:1603-1629`); per-product cap 300 lb/ac for P₂O₅ and K₂O (`src/farmbench/engine/nutrient-timing.ts:458-475`; `src/farmbench/tools/registry-work-orders.ts:1304-1320`). | source-verified |
| Executed | Scheduler `fertilize` routes to `createFertilizerWorkOrder` (`src/farmbench/tools/registry/scheduler.ts:355-357`); completion dispatches to `applyFertilizerWorkOrder` (`src/farmbench/engine/crop-completion.ts:1703-1705`). | source-verified |
| Effective P | `p2o5KgHaToElementalPKgHa` multiplies by `P2O5_TO_P` (`src/farmbench/engine/soil.ts:830-833`), then `applyNutrients` writes the pool (`:683-692, 747-788`). | source-verified |
| Effective K | `k2oKgHaToElementalKKgHa` multiplies by `K2O_TO_K` (`src/farmbench/engine/soil.ts:835-837`), same pool write. | source-verified |
| Inventory consumed | `rate × acres` lb consumed and expensed at book value (`src/farmbench/engine/crop-operations.ts:557-563, 598-617, 804-849`). | source-verified |
| Uptake curve | `applyCropNutrientUptake` draws P/K demand through the beta CDF and removes at most the pool; sufficiency is `uptake/potential` (`src/farmbench/engine/crop-nutrients.ts:226-275`; `src/farmbench/engine/nutrient-demand.ts#nutrientDemandForGddInterval`). | source-verified |
| Runoff | Above the published thresholds P 12 / K 90 kg/ha, runoff removes excess × 0.02 × transport (capped at 8 % of the pool) in the agronomy weather pass (`src/farmbench/engine/soil.ts:1355-1357, 1420-1456`; caller `src/farmbench/engine/agronomy-field-weather.ts:350-383`). | source-verified |
| Persisted record | Dated application record with product, rate, acres, year/day (`src/farmbench/engine/crop-operations.ts:780-799`). | source-verified |

## Trace

- Public tool: `fertilise_field` (`src/farmbench/tools/registry/field-work.ts:588`).
- Handler: `createFertilizerWorkOrder` (`src/farmbench/tools/registry-work-orders.ts:1190`).
- Engine mutation: `applyFertilizerWorkOrder` → `applyNutrients` (`src/farmbench/engine/crop-operations.ts:531-582`); runoff losses via `applyNutrientFlux` (`src/farmbench/engine/agronomy-field-weather.ts:350-383`).
- Scheduler/Night caller: `maybeActivateCropWorkOrder` (`src/farmbench/tools/registry-work-orders.ts:1676-1679`); agronomy per-tick pass.
- Persisted state/invariants: soil pools, `fertilizerApplications`; `assertNutrientMassBalance` (`src/farmbench/engine/soil.ts:652`).
- Observation: field status soil P/K and runoff rows (see stage 6).
- Ledger/NAV: application expense posted at completion; remaining inventory stays in NAV.

## Findings

None specific to this stage: both nutrients genuinely mutate persisted soil at the published lb/ac → elemental kg/ha conversion, and the runoff threshold is live in settlement. The runoff reachability and display issues are recorded in stages 4 and 6.

## Stage verdict

**Pass.**
