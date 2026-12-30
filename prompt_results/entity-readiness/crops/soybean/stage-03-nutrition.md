# Stage 3 — Nutrition: good and bad

**Outcome:** functional (source-verified), with a note that `nitrogenStressFactor`
is an advisory helper while the live sufficiency path is
`crop-nutrients.ts#applyCropNutrientUptake` + `nutrientQuality`.

## Evidence matrix

| Check | Evidence class | Source symbol / path | Status |
|---|---|---|---|
| Reference N 30 lb/ac and legume credit 40 lb/ac live in catalog | source-verified | `crops/soybean.json`; `engine/nutrient-recommendations.ts#SOYBEAN_NITROGEN_CREDIT_LB_AC` | pass |
| Legume credit precondition: only harvested soybean (not consecutive) or alfalfa/cover_mix | source-verified | `engine/crop-completion-harvest.ts` credit blocks (`crop.id === 'soybean' && last !== 'soybean'`); `crop-zone-commit.ts`; `crop-quality.ts#refinedRotationQualityFactor` successor check | pass |
| `fertilizerNutrientApplication` applies fertilizer to soil N/P/K | source-verified | `engine/crop-operations.ts`; `engine/soil.ts#applyNutrientFlux` | pass |
| Beta uptake shapes: `cumulativeBetaUptake`, `betaUptakePeak` | source-verified | `engine/nutrient-demand.ts#cumulativeBetaUptake`, `#betaUptakePeak` | pass |
| `applyCropNutrientUptake` advances N/P/K uptake and nutrientQuality | source-verified | `engine/crop-nutrients.ts#applyCropNutrientUptake`; `engine/agronomy.ts` call | pass |
| `settleCropNutrientsAtHarvest` debits soil at harvest and caps by pool | source-verified | `engine/crop-nutrients.ts#settleCropNutrientsAtHarvest`; crop completion call | pass |
| `nitrogenStressFactor` bounded to [0,1] for low sufficiency | source-verified | `engine/yield.ts#nitrogenStressFactor` | pass (advisory helper; live sufficiency is nutrientQuality) |
| Fall N denitrification/leaching and mass balance | source-verified | `engine/soil.ts#dailyDenitrificationLossKgHa`, `#nutrientMassBalance`; agronomy tick | pass |
| Lime pH correction and staleness | source-verified | `engine/soil-grading.ts#limeStaleStatus`, `#LIME_STALE_DAYS`; `engine/crop-operations.ts#applyLimeWorkOrder`; `fieldDecisionProjection` | pass |
| 70 bu/ac ceiling export debits the soil pool | source-verified | `engine/crop-nutrients.ts#cropNutrientRemovalKgHa`; harvest settlement | pass |

## End-to-end trace

- **Tools**: `fertilise_field` (work order), `apply_lime`, `get_nutrient_status`,
  `get_field_status`, `get_observation`, `plant_field`.
- **Handler**: `crop-operations.ts#applyFertilizerWorkOrder` /
  `#applyLimeWorkOrder` write persisted soil state; the agronomy tick calls
  `applyCropNutrientUptake` with the crop's N/P/K demand shapes.
- **Engine mutation**: soil N/P/K pools change per tick; harvest
  `settleCropNutrientsAtHarvest` exports the harvested grain's N/P/K and caps
  removal at the available pool.
- **Legume credit**: soybean harvest adds 40 lb/ac (44.83 kg/ha) split half
  nitrate/half ammonium; the credit does not stack on consecutive soybean.
- **Observation**: `fieldDecisionProjection` publishes sufficiency rows,
  `limitingNutrient`, `nutrientQuality`, MRTN and residue/cover/legume credits;
  `get_field_status` exposes soil chemistry.
- **Invariants**: `soil.ts#assertSoilState` and `assertNonNegative` on pools.

## Notes

- The prompt's "heavy N suppresses nodulation" is not a separate modelled
  penalty; the design models N sufficiency, crop uptake and export, and the
  credit precondition. This is an agronomic simplification, not a dead loop.
- No inoculation model was found; the N credit and uptake are the live
  fertility seam.

