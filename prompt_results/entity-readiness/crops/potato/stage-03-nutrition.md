# Stage 3 - Nutrition: good and bad

**Stage verdict: Fully functional (source-verified).**
**Evidence basis:** source-only; runtime **not re-probed**.

## Intended reality

Potatoes have the highest catalog N reference at 200 lb/ac. Product conversion, beta uptake, per-tick
uptake and harvest settlement must move N/P/K and nitrogen stress must respond at this high target. Good
practice is split/timed N inside the uptake curve, lime for pH and K for tuber quality; bad practice is
excess N (delayed maturity, hollow heart), stale lime, fall N on wet ground, or expecting the crop to fix
its own N.

## Evidence matrix

| Claim | Source symbol | Evidence |
|---|---|---|
| 200 lb/ac reference | `catalog/data/crops/potato.json` (`nitrogen_reference_lb_ac: 200`) | source-verified |
| Product -> N/P/K and soil | `src/farmbench/engine/fertilizer.ts#fertilizerNutrientApplication`; `src/farmbench/engine/crop-operations.ts#applyFertilizerWorkOrder` -> `src/farmbench/engine/soil.ts#applyNutrients` | source-verified |
| Uptake curve and per-tick draw | `src/farmbench/engine/nutrient-demand.ts#cumulativeBetaUptake`, `#nutrientDemandForGddInterval`, `#betaUptakePeak`; `src/farmbench/engine/crop-nutrients.ts#applyCropNutrientUptake` from `agronomy.ts` | source-verified |
| Harvest export | `src/farmbench/engine/crop-nutrients.ts#settleCropNutrientsAtHarvest` from `crop-completion-harvest.ts` and `crop-zone-commit.ts` | source-verified |
| N stress responds | `src/farmbench/engine/yield.ts#nitrogenStressFactor` inside `applyCropNutrientUptake` | source-verified |
| Excess N grades down | `src/farmbench/engine/crop-quality.ts#potatoExcessNitrogenGradeFactor` (200 x 1.12085 kg/ha reference, max 8% haircut above 1.5x) consumed in `harvestQualityOverlay` | source-verified |
| Excess N delays maturity / moisture | `src/farmbench/engine/crop-completion.ts#excessNitrogenHarvestOverlay` (moisture uplift and value factor) | source-verified |
| Timing and retention | `src/farmbench/engine/nutrient-timing.ts#fallAnhydrousAllowed`, `#wetSpringRetention`, `#splitNitrogenEfficacy`, `#isTopDressPastCutoff`; `src/farmbench/engine/fertilizer.ts#nitrogenRetentionForApplication` | source-verified |
| Denitrification / mass balance | `src/farmbench/engine/soil.ts#dailyDenitrificationLossKgHa`, `#nutrientMassBalance` | source-verified |
| No self-fixation | `src/farmbench/engine/nutrient-demand.ts#cropNitrogenFixationFraction` has no potato fixation | source-verified |

## End-to-end trace

- **Public tool/action:** `fertilise_field`; `get_soil_report`; `get_malting_n_guidance` is barley-only.
- **Schema/registration/availability:** `fieldWorkToolEntries`.
- **Handler:** `createOperationWorkOrder` -> scheduler -> `applyFertilizerWorkOrder`.
- **Engine mutation:** soil N/P/K pools, pH acidification; stand nutrient uptake.
- **Scheduler/Night caller:** agronomy uptake; harvest settlement.
- **Persisted state/invariants:** soil pools, stand uptake record; `nutrientMassBalance`.
- **Observation/alert:** nutrient sufficiency readout; soil report.
- **Ledger/NAV settlement:** fertilizer inventory consumed; harvest value factor carries excess-N haircut.

## Discrepancies

None at this stage. The 200 lb/ac reference reaches both uptake and the excess-N grade haircut.
