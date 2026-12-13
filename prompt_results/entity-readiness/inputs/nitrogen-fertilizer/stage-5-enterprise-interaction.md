# Stage 5: Interaction with the enterprise

Entity `fertilizer-n`. Setup: seed 42 · current ruleset (`realism_v1`) · "standard diversified farm" · 365 days · runtime **not re-probed**.

## Evidence matrix

| Gate | Finding | Class |
|---|---|---|
| Nutrient effect reaches the stand | `applyCropNutrientUptake` returns `nutrientQuality` (Liebig sufficiency × burn × fruit-set), which `createAgronomySystem` folds with pH into the day's nutrient channel (`src/farmbench/engine/crop-nutrients.ts:192-322`; `src/farmbench/engine/agronomy.ts:1404-1414, 1971-1973`). | source-verified |
| Quality reaches yield | The six category qualities are multiplied by `dailyQualityProduct` and accumulated on the stand (`src/farmbench/engine/phenology.ts:740-752, 853-906`); `biologicalYield` applies the accumulated product to yield potential (`src/farmbench/engine/yield.ts:25-33`). | source-verified |
| Dependent reads use persisted truth | Harvest reads the stand's persisted `soilNutrientUptakeKgHa` and cumulative quality, not the caller's claimed application (`src/farmbench/engine/crop-completion-harvest.ts`; observation at `src/farmbench/engine/observe-views.ts:3297-3308`). | source-verified |
| Harvest export is bounded | `settleCropNutrientsAtHarvest` removes only the net export above soil uptake, capped by the remaining soil pool (`src/farmbench/engine/crop-nutrients.ts:331-413`); `applyNutrients` re-splits the legume credit (`src/farmbench/engine/crop-completion-harvest.ts:627-632`). | source-verified |
| Reference N and removal | Corn reference 148 lb N/ac; harvest removal 0.90 lb N/bu via `NUTRIENT_REMOVALS.corn` (`src/farmbench/engine/nutrient-demand.ts:296-302`). | source-verified |
| Herd state | Nitrogen fertilizer has no direct livestock path; only generic soil/forage links apply, so no herd claim is made. | source-verified (N/A) |

## Trace

- Public tool: `fertilise_field` (`src/farmbench/tools/registry/field-work.ts:588`).
- Handler: `createFertilizerWorkOrder` (`src/farmbench/tools/registry-work-orders.ts:1190`).
- Engine mutation: `applyFertilizerWorkOrder` → `applyNutrients` (`src/farmbench/engine/crop-operations.ts:531-582`).
- Scheduler/Night caller: agronomy per-tick pass `createAgronomySystem` (`src/farmbench/engine/agronomy.ts:1404-1414`).
- Persisted state/invariants: stand quality sums and soil pools; `assertStateInvariants` (`src/farmbench/engine/state/invariants.ts:1087`).
- Observation/alert: field status nutrient rows (`src/farmbench/engine/observe-views.ts:2429-2433, 2829-2833`).
- Ledger/NAV: application expense posted at completion (stage 3); standing crop value via `growingCropValueCents` (`src/farmbench/engine/crop-valuation.ts`).

## Findings

None at this stage. The N effect reaches the same quality product that settles yield, and downstream reads use persisted stand state rather than caller labels.

## Stage verdict

**Pass.**
