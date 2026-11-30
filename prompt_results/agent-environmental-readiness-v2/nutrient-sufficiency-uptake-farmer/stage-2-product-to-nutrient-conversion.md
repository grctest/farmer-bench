# Stage 2 — Product-to-nutrient conversion

## What the agent needs

Fertilize work orders must turn catalog products into real N/P/K units added to the soil, with timing/retention effects preserved end-to-end.

## What works

- `fertilizerNutrientApplication` (`src/farmbench/engine/fertilizer.ts:32-67`) maps `fertilizer-n/p2o5/k2o` to nitrogen/phosphorus/potassium with lb/ac→kg/ha conversion and P2O5/K2O→elemental conversion. It validates rate, treated fraction and retention in [0,1]. [source-verified]
- `applyFertilizeCompletion` (`src/farmbench/engine/crop-operations.ts:240-285`) calls it, then `applyNutrients` (`soil.ts:637`) — [runtime-probed] applying 20 kg/ha N to a 30 kg/ha pool yields 50 kg/ha. It also adds split-N and incorporation efficacy and an acidification step on synthetic N. [source-verified]
- Docs: `lat.md/crops.md#Crops and soil#Nutrients and fertilizer`, `lat.md/tool-domains.md#Work-order tools`. [source-verified]

## What is broken or missing

- **N-01 (Medium-High):** `fertilize` work orders persist `effectData.nitrogenRetentionFactor` from the fall-N/wet-spring assessment (`src/farmbench/tools/registry-work-orders.ts:1295-1297`), but the completion path calls `fertilizerNutrientApplication` with only three arguments (`crop-operations.ts:261-265`), so the 4th parameter defaults to 1 (`fertilizer.ts:36`). The wet-spring retention decision is silently discarded; nitrogen is over-credited in a wet spring. [source-verified]
- The `nitrogenEfficacy` now applied at completion is split-N/incorporation only; it does not subsume the missing retention factor. [source-verified]

## How to fix

Pass `effectData.nitrogenRetentionFactor` as the 4th argument in `applyFertilizeCompletion`, defaulting to 1 only when the field is absent. Add a band test asserting fall-N in a wet spring credits less than a dry spring at the same rate.

## Renewal (current source)

Stage is fully functional: `crop-operations.ts:261-276` calls `nitrogenRetentionForApplication(persistedRetentionFactor)` and passes the result as the fourth argument to `fertilizerNutrientApplication` (`:271-276`), so wet-spring retention is no longer discarded. N-01 is resolved.
