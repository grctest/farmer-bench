# Stage 3 - Nutrition: good and bad

**Stage verdict: Fully functional (source-verified).**
**Evidence basis:** source-only; runtime **not re-probed**.

## Intended reality

Alfalfa has null N credit and null N reference: it fixes its own nitrogen, so the benchmark must not invent an N bill or an automatic credit that other crops receive. `applyCropNutrientUptake` and the beta curve must still move P/K into the stand and harvest settlement must debit removal at each cutting. Good practice is lime plus P/K maintenance; bad practice is assuming a large N application helps, stale lime, or fall nutrients on wet ground.

## Evidence matrix

| Claim | Source symbol | Evidence |
|---|---|---|
| Null N reference/credit | `catalog/data/crops/alfalfa.json` | source-verified |
| Uptake baseline and beta shape | `src/farmbench/engine/nutrient-demand.ts#cropUptakeShapes`, `#cropUptakeBaseline` (alfalfa entry), `#cumulativeBetaUptake`, `#betaUptakePeak` | source-verified |
| Per-tick uptake with fixation | `src/farmbench/engine/crop-nutrients.ts#applyCropNutrientUptake` (`cropNitrogenFixationFraction(stand.cropId, soil.nitrogenKgHa)`) from `agronomy.ts` | source-verified |
| Fixation fraction | `src/farmbench/engine/nutrient-demand.ts#cropNitrogenFixationFraction` (baseline fraction, suppressed above 60 kg/ha soil N) | source-verified |
| Harvest export per cut | `src/farmbench/engine/crop-nutrients.ts#settleCropNutrientsAtHarvest` called on each perennial cut | source-verified |
| N stress responds | `src/farmbench/engine/yield.ts#nitrogenStressFactor` | source-verified |
| Product -> soil and pH | `src/farmbench/engine/fertilizer.ts#fertilizerNutrientApplication`; `src/farmbench/engine/crop-operations.ts#applyFertilizerWorkOrder` -> `src/farmbench/engine/soil.ts#applyNutrients`, `acidificationPhDelta` | source-verified |
| Denitrification / mass balance | `src/farmbench/engine/soil.ts#dailyDenitrificationLossKgHa`, `#nutrientMassBalance` | source-verified |

## End-to-end trace

- **Public tool/action:** `fertilise_field`, `apply_lime`, `get_soil_report`.
- **Schema/registration/availability:** `fieldWorkToolEntries`.
- **Handler:** `applyFertilizerWorkOrder`, `applyLimeWorkOrder`.
- **Engine mutation:** soil P/K/N and pH; stand uptake.
- **Scheduler/Night caller:** agronomy uptake; harvest settlement per cut.
- **Persisted state/invariants:** soil pools, stand uptake; mass balance.
- **Observation/alert:** nutrient sufficiency; stand age.
- **Ledger/NAV settlement:** input inventory consumed; lot value.

## Discrepancies

- **ALF-12 (Low):** harvest settlement computes fixation without soil N, unlike the uptake path.
- No invented N bill was found: alfalfa's catalog N reference is null and the fixation fraction supplies its N credit.
