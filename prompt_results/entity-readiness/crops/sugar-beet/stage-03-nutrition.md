# Stage 3 - Nutrition: good and bad

**Stage verdict: Fully functional (source-verified).**
**Evidence basis:** source-only; runtime **not re-probed**.

## Intended reality

The reference is 150 lb N/ac, with a real risk that excess late N lowers sucrose and raises impurities.
Product conversion, beta uptake, per-tick uptake and harvest settlement must move N/P/K and nitrogen stress
must respond. Good practice is split N inside the curve with lime; bad practice is late heavy N, stale lime,
fall N on wet ground, or expecting fixation.

## Evidence matrix

| Claim | Source symbol | Evidence |
|---|---|---|
| 150 lb/ac reference | `catalog/data/crops/sugar_beet.json` | source-verified |
| Product -> N/P/K and soil | `src/farmbench/engine/fertilizer.ts#fertilizerNutrientApplication`; `src/farmbench/engine/crop-operations.ts#applyFertilizerWorkOrder` -> `src/farmbench/engine/soil.ts#applyNutrients` | source-verified |
| Beta uptake and draw | `src/farmbench/engine/nutrient-demand.ts#cumulativeBetaUptake`, `#nutrientDemandForGddInterval`, `#betaUptakePeak`; `src/farmbench/engine/crop-nutrients.ts#applyCropNutrientUptake` from `agronomy.ts` | source-verified |
| Harvest export | `crop-nutrients.ts#settleCropNutrientsAtHarvest` from harvest and zone completion | source-verified |
| N stress responds | `src/farmbench/engine/yield.ts#nitrogenStressFactor` | source-verified |
| Excess N lowers sucrose | `src/farmbench/engine/crop-quality.ts#sugarBeetQuality` (`Math.max(0, nitrogen - 150) x 0.008` on sugar, tare from water) | source-verified |
| Timing/retention | `src/farmbench/engine/nutrient-timing.ts#fallAnhydrousAllowed`, `#wetSpringRetention`, `#splitNitrogenEfficacy`; `src/farmbench/engine/fertilizer.ts#nitrogenRetentionForApplication` | source-verified |
| Denitrification/mass balance | `src/farmbench/engine/soil.ts#dailyDenitrificationLossKgHa`, `#nutrientMassBalance` | source-verified |
| No self-fixation | `src/farmbench/engine/nutrient-demand.ts#cropNitrogenFixationFraction` (no sugar beet) | source-verified |
| Stewardship audit | `src/farmbench/engine/specialty-contracts.ts#postStewardshipFine`, `#stewardshipAudit` | source-verified |

## End-to-end trace

- **Public tool/action:** `fertilise_field`, `get_soil_report`, `apply_lime`.
- **Schema/registration/availability:** `fieldWorkToolEntries`.
- **Handler:** `applyFertilizerWorkOrder`/`applyLimeWorkOrder`.
- **Engine mutation:** soil N/P/K, pH; stand uptake.
- **Scheduler/Night caller:** agronomy uptake; harvest settlement.
- **Persisted state/invariants:** soil pools, stand uptake; `nutrientMassBalance`.
- **Observation/alert:** nutrient sufficiency; projected sugar/tare in `get_field_status`.
- **Ledger/NAV settlement:** input inventory consumed; quality factor in lot value.

## Discrepancies

- **SGB-01 (High):** the quality factor's upside is not paid in cash at sale (stage 10); the sucrose effect itself is live.
- No other discrepancy: late N demonstrably lowers sugar through `sugarBeetQuality`.
