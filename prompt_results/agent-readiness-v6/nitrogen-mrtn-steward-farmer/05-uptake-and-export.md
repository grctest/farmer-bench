# Stage 5 - Uptake and export

**Evidence basis:** rulesetId `realism_v1`; opening scenario `standard` (opening seed `''`); horizon 365 days / 1,460 ticks; run seed not fixed (source-only audit, no dispatcher probe).

**Verdict:** Fully functional (source-verified), with one Low reporting finding.

## Evidence matrix

| Gate | Evidence | Class |
| --- | --- | --- |
| Exposed | Public path is `harvest_field` (`src/farmbench/tools/registry/field-work.ts:646`, phase `'*'`) plus the orientation reads. Uptake itself runs in the tick, not a tool. | source-verified |
| Reachable | `src/farmbench/engine/agronomy.ts#createAgronomySystem` calls `applyCropNutrientUptake` for every field with a stand (line 1433) and persists `soilNutrientUptakeKgHa` (line 2055). Harvest completion is reached from `applyHarvestCompletion`. | source-verified |
| Executed | `src/farmbench/engine/crop-nutrients.ts#applyCropNutrientUptake` -> `nutrientDemandForGddInterval` over `cropUptakeShapes`/`cropUptakeBaseline` -> `applyNutrientFlux`. Harvest: `src/farmbench/engine/crop-completion-harvest.ts:830` (whole field), `src/farmbench/engine/crop-zone-commit.ts:633` (zones), `src/farmbench/engine/crop-completion.ts:1572` (flowers) call `settleCropNutrientsAtHarvest`. | source-verified |
| Effective | Beta CDF distributes demand over elapsed GDD (`#cumulativeBetaUptake`, `#betaUptakePeak`); N fixation reduces legume demand (`#cropNitrogenFixationFraction`, suppressed by soil N); Liebig `min` sufficiency x burn x fruit-set drives `nutrientQuality`; harvest removes only `max(0, removal - in-season uptake)` capped by the available soil pool and returns residues to active-organic N and P/K pools. | source-verified |
| Observable | Sufficiency rows via `get_nutrient_status` (`nutrientUptakeProfile`, `nutrientSufficiencyBand`); harvest explain view reads the same helpers. | source-verified |
| Settled | No ledger entry for uptake; harvest lot value and later sale carry the quality. Mass balance is asserted in `updateSoilWithFlux` via `assertNutrientMassBalance`. | source-verified |
| Repeatable | Stand is cleared at harvest and the order id keys completion, so the settlement cannot replay. | source-verified |

## Trace

- Demand: `src/farmbench/engine/nutrient-demand.ts#cropUptakeShapes`, `#cropUptakeBaseline`, `#cropPotentialNutrientUptakeKgHa`, `#cropNutrientYieldScale`, `#cumulativeBetaUptake`, `#nutrientDemandForGddInterval`, `#betaUptakePeak`, `#cropNitrogenFixationFraction`.
- Uptake: `src/farmbench/engine/crop-nutrients.ts#applyCropNutrientUptake`, `#nitrogenFruitSetFactor`, `#nutrientCalibrationHooks`.
- Export: `src/farmbench/engine/crop-nutrients.ts#settleCropNutrientsAtHarvest`; `src/farmbench/engine/nutrient-demand.ts#cropNutrientRemovalKgHa`.
- Soil math: `src/farmbench/engine/soil.ts#applyNutrientFlux`, `#nutrientMassBalance`, `#assertNutrientMassBalance`.
- Cover crop: `cropUptakeBaseline` with `returnsToOrganicPoolAtTermination` returns zero removal instead of throwing - all catalog crops have both an uptake and removal profile (checked across `src/farmbench/catalog/data/crops/*.json`).

## Finding

- **N29-M8 (Medium):** `settleCropNutrientsAtHarvest` removes only the pool-capped export from soil but returns the uncapped `exportedKgHa`, so the reported export can exceed what was actually removed. The soil side is safe; the observation/report side is not.
