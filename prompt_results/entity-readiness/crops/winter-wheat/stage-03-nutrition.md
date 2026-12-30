# Stage 3 — Nutrition: good and bad

## What the source does

- **Reference N**: `winter_wheat.json#nitrogen_reference_lb_ac` is `90`; the
  crop guide publishes `nitrogenReferenceLbAc: 90` (not a generic small-grain
  default).
- **Uptake shape**: `nutrient-demand.ts#cumulativeBetaUptake` /
  `betaUptakePeak` shape the demand curve; `crop-nutrients.ts#applyCropNutrientUptake`
  draws N/P/K from soil pools by thermal time with a Liebig
  `min(N,P,K sufficiency)` and burn factors (`N_BURN_RATIO_TRIGGER` 1.4× demand,
  floor 0.3; paired P/K thresholds) in `spatial-nutrients-spray-health.ts`.
- **Stress response**: `yield.ts#nitrogenStressFactor` falls as sufficiency
  drops and feeds the nitrogen-quality channel.
- **Harvest export**: `crop-nutrients.ts#settleCropNutrientsAtHarvest` removes
  the realized export above in-season uptake, capped by the available pool, and
  returns residues to organic pools; unknown profiles throw rather than exporting
  zero.
- **Denitrification/leaching**: `soil.ts#dailyDenitrificationLossKgHa` and
  `nutrientMassBalance` reconcile wet-ground N loss; a late spring top-dress
  inside/outside the beta curve is priced by the uptake shape.
- **Lime**: `apply_lime` / `applyLimeWorkOrder` raises pH via
  `soil.ts#acidificationPhDelta` (4.5 floor); stale lime keeps its
  `soilGradingQualityFactor` drag until `soil_test`.

## Evidence matrix

| Claim | Source symbol | Class |
|---|---|---|
| 90 lb/ac N reference is crop-specific | `catalog/data/crops/winter_wheat.json`, `get_crop_guide.nitrogenReferenceLbAc` | source-verified |
| Uptake follows a beta curve | `nutrient-demand.ts#cumulativeBetaUptake`, `#betaUptakePeak` | source-verified |
| N/P/K actually move and stress yields | `crop-nutrients.ts#applyCropNutrientUptake`; `yield.ts#nitrogenStressFactor` | source-verified |
| 80 bu/ac grain exports from the pool | `crop-nutrients.ts#settleCropNutrientsAtHarvest` | source-verified |
| Wet-ground loss and balance reconcile | `soil.ts#dailyDenitrificationLossKgHa`, `#nutrientMassBalance` | source-verified |
| Lime changes pH and staleness drags quality | `soil.ts#acidificationPhDelta`, `soil-grading.ts#soilGradingQualityFactor` | source-verified |

## Findings

No new finding. Magnitudes remain provisional per `nutrientCalibrationHooks`
(estimate/low); not independently calibrated.

## Regression scenarios

- Positive: a split application inside the beta uptake curve raises grain N and
  the harvest export matches soil-pool debit; over-application trips the burn
  ratio and cuts quality.
- Negative: a top-dress booked after the uptake window has no N uptake effect
  and cannot raise grain protein; denitrification removes N on saturated ground.

