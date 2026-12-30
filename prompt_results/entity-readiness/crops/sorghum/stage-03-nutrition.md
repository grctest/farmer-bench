# Stage 3 — Nutrition: good and bad

**Outcome:** partially functional (source-verified). Uptake, export, stress and
denitrification are wired and profile-specific, but the engine's sorghum uptake baseline
targets 120 bu/ac and 145 kg N/ha against the published 100 lb/ac reference and 110 bu/ac
yield ceiling (**F-05, Medium**).

## Evidence matrix

| Check | Evidence class | Source symbol / path | Status |
|---|---|---|---|
| 100 lb/ac N reference published | source-verified | `catalog/data/crops/sorghum.json` `nitrogen_reference_lb_ac: 100`; `nutrient-recommendations.ts#SMALL_GRAIN_N_CROPS` includes sorghum; `#smallGrainNitrogenRecommendation` | pass |
| Recommendation not replaced by corn MRTN | source-verified | `nutrient-recommendations.ts#CORN_MRTN_BANDS` is corn-only; `SMALL_GRAIN_N_CROPS` branches before it | pass |
| Fertiliser application moves N/P/K | source-verified | `engine/fertilizer.ts#fertilizerNutrientApplication`; `crop-operations.ts#applyFertilizerWorkOrder` | pass |
| Uptake shape and peak | source-verified | `engine/nutrient-demand.ts#SORGHUM_UPTAKE_SHAPES`, `#cumulativeBetaUptake`, `#betaUptakePeak` | pass |
| Per-tick uptake | source-verified | `engine/crop-nutrients.ts#applyCropNutrientUptake`; called from `agronomy.ts` | pass |
| Harvest export debits soil pool | source-verified | `engine/crop-nutrients.ts#settleCropNutrientsAtHarvest` | pass |
| `nitrogenStressFactor` consumed | source-verified | `engine/yield.ts#nitrogenStressFactor`; `agronomy.ts`; `get_field_status` nitrogen stress | pass |
| Denitrification/leaching on wet fall N | source-verified | `engine/soil.ts#dailyDenitrificationLossKgHa`; `#nutrientMassBalance` | pass |
| Uptake baseline vs ceiling | source-verified | `nutrient-demand.ts` sorghum `targetYield: 120` (above `yield_ceiling` 110), `nitrogenKgHa: 145` vs 100 lb/ac reference | **F-05 (Medium)** |
| 56 lb/bu export basis | source-verified | `core/units.ts#BUSHEL_WEIGHT_POUNDS.sorghum = 56`; `nutrient-demand.ts` sorghum `nitrogenLbPerUnit: 0.8` | pass |
| Dryland N over-application guard | source-verified | `crop-nutrients.ts` burn factors / `N_BURN_RATIO_TRIGGER` (soil N > 1.4× demand) | pass |

## End-to-end trace

- **Tools**: `fertilise_field`, `soil_test`, `get_field_status`.
- **Handler**: `crop-operations.ts#applyFertilizerWorkOrder`, `#applyLimeWorkOrder`.
- **Engine mutation**: `fertilizer.ts#fertilizerNutrientApplication` adds to the soil
  pool; `crop-nutrients.ts#applyCropNutrientUptake` draws it over thermal time;
  `#settleCropNutrientsAtHarvest` exports it at harvest.
- **Scheduler/Night**: agronomy tick applies uptake and `soil.ts` denitrification.
- **Persisted state**: `FieldState.soil` N/P/K/organic pools; stand `nutrientDemand`.
- **Observation**: `get_field_status` publishes `nitrogenStress` and `nextEnablingTool`
  (`fertilise_field` when > 0.25).
- **Ledger/NAV**: input cost at purchase; no nutrition posting at harvest.
- **Invariants**: `nutrientMassBalance` reconciliation.

## Findings

- **F-05 (Medium)**: `nutrient-demand.ts` sorghum `targetYield` is 120 bu/ac and
  `nitrogenKgHa` is 145, while the catalog publishes a 110 bu/ac ceiling and a
  100 lb/ac reference. The engine models demand for a crop the ceiling forbids, so a
  plan sized to the 100 lb/ac reference can show a permanent sufficiency gap. Fix: set
  the sorghum uptake baseline targetYield to 110 and reconcile `nitrogenKgHa` with the
  100 lb/ac reference, then assert the baseline does not exceed `yield_ceiling`.
