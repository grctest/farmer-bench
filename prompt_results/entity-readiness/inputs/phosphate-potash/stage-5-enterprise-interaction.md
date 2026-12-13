# Stage 5: Interaction with the enterprise

Entities `fertilizer-p2o5` / `fertilizer-k2o`. Setup: seed 42 · current ruleset (`realism_v1`) · "standard diversified farm" · 365 days · runtime **not re-probed**.

## Evidence matrix

| Gate | Finding | Class |
|---|---|---|
| Effect reaches the stand | `applyCropNutrientUptake` returns `nutrientQuality`; agronomy folds it with pH into the daily nutrient channel (`src/farmbench/engine/crop-nutrients.ts:192-322`; `src/farmbench/engine/agronomy.ts:1404-1414, 1971-1973`). | source-verified |
| Quality reaches yield | `dailyQualityProduct` multiplies the six channels and accumulates on the stand (`src/farmbench/engine/phenology.ts:740-752, 853-906`); `biologicalYield` applies it (`src/farmbench/engine/yield.ts:25-33`). | source-verified |
| Dependent reads use persisted truth | Harvest reads the stand's persisted uptake and cumulative quality (`src/farmbench/engine/crop-completion-harvest.ts`; `src/farmbench/engine/observe-views.ts:3297-3308`). | source-verified |
| Harvest export | `settleCropNutrientsAtHarvest` removes net P/K export, capped by the soil pool, and returns the unused share to the pools (`src/farmbench/engine/crop-nutrients.ts:331-413`). | source-verified |
| Reference removal | Corn removal 0.40 lb P₂O₅ and 0.30 lb K₂O per bu through `NUTRIENT_REMOVALS.corn` (`src/farmbench/engine/nutrient-demand.ts:296-302`), converted to elemental P/K at `:505-516`. | source-verified |
| Herd state | No direct herd path for mineral fertilizer; no herd claim is made. | source-verified (N/A) |

## Trace

- Public tool: `fertilise_field` (`src/farmbench/tools/registry/field-work.ts:588`).
- Handler/engine mutation: `createFertilizerWorkOrder` → `applyFertilizerWorkOrder` (`src/farmbench/tools/registry-work-orders.ts:1190`; `src/farmbench/engine/crop-operations.ts:531-582`).
- Scheduler/Night caller: agronomy per-tick pass (`src/farmbench/engine/agronomy.ts:1404-1414`).
- Persisted state/invariants: stand quality sums and P/K pools (`src/farmbench/engine/state/invariants.ts:1087`).
- Observation: field status P/K and uptake rows (`src/farmbench/engine/observe-views.ts:2829-2833, 3297-3308`).
- Ledger/NAV: expense at application; standing crop in NAV via `growingCropValueCents`.

## Findings

None at this stage: the P/K effect reaches the same quality product that settles yield, and downstream reads use persisted stand state.

## Stage verdict

**Pass.**
