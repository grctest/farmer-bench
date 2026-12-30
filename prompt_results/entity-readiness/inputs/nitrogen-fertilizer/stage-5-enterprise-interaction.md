# Stage 5 — Interaction with the enterprise

Verify the input's effect reaches yield, quality or herd state at the right stage and that dependent reads consume persisted truth rather than the caller's claimed application.

## Complete trace

| Element | Exact source |
|---|---|
| Soil → uptake | `agronomy.ts:1465` calls `crop-nutrients.ts#applyCropNutrientUptake` each tick; `nutrientDemandForGddInterval` uses the crop's beta curve; uptake is capped by the pool (`Math.min(soilDemand, pool)`); soil debited via `applyNutrientFlux` |
| N sufficiency | `nitrogenStressFactor((uptake + fixation)/potential)` (`yield.ts:104`) — single writer for the N channel |
| Quality fold | `agronomy.ts:2050` passes `nutrientQuality` (and `phQualityFactor`) to `advanceCropStandTick`; `phenology.ts#dailyQualityProduct` (line 882) compounds it into the stand's accumulated quality |
| Yield settlement | `yield.ts#yieldPotential` (line 18) × `#biologicalYield` (line 29) with `cumulativeQuality`; harvest settlement reads the stand, not caller labels |
| Harvest N removal | `crop-nutrients.ts#settleCropNutrientsAtHarvest` (line 328), called by `crop-completion.ts:1577`, `crop-zone-commit.ts:857`, `crop-completion-harvest.ts:908`; corn `nitrogenLbPerUnit: 0.9` (`nutrient-demand.ts:298`) |
| Dependent reads | `get_nutrient_status` (`observability.ts:2726`), `get_nitrogen_balance` (`observability.ts:2816`), `fieldDecisionProjection.nutrientAdvice` (`observe-alerts.ts:3979`) — all read persisted `field.soil` / stand uptake |
| Read of applied history | `completedFertilizerApplications` (`src/farmbench/engine/compliance.ts:44`) reads `status === 'complete'` work orders |
| Herd interaction | none for N fertiliser (scope guardrail) |

## Evidence matrix

| Claim | Exact symbol | File:line | Evidence class | Result |
|---|---|---|---|---|
| Applied N raises the soil pool and the crop draws it down | `applyCropNutrientUptake` | `src/farmbench/engine/crop-nutrients.ts:189` | source-verified | PASS |
| N sufficiency reaches daily quality | `advanceCropStandTick`, `dailyQualityProduct` | `src/farmbench/engine/agronomy.ts:2050`, `phenology.ts:882` | source-verified | PASS |
| Quality reaches harvested yield | `yieldPotential`, `biologicalYield` | `src/farmbench/engine/yield.ts:18`, `:29` | source-verified | PASS |
| Harvest removes 0.90 lb N/bu (corn) | `settleCropNutrientsAtHarvest` | `src/farmbench/engine/nutrient-demand.ts:298`, `crop-nutrients.ts:328` | source-verified | PASS |
| Dependent reads use persisted soil truth | `get_nutrient_status`, `fieldDecisionProjection` | `src/farmbench/tools/registry/observability.ts:2726`, `src/farmbench/engine/observe-alerts.ts:3979` | source-verified | PASS |
| Applied history is state-derived | `completedFertilizerApplications` | `src/farmbench/engine/compliance.ts:44` | source-verified | PASS |
| pH drift from N reaches zoned fields | `acidificationPhDelta` (whole-field only) | `src/farmbench/engine/crop-operations.ts:583`, no zoned caller | source-verified | **FAIL (F-N3)** |

## Gate verdict

**Partially functional.** The N → quality → yield → harvest-export chain is live and reads persisted soil state. Because the default zoned path never applies `acidificationPhDelta`, one documented enterprise variable (soil pH) does not respond to N on the standard field.
