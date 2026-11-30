# Stage 5 — Fertility and yield debit

Lost topsoil and nutrients must reduce pools and settled yield.

## What works
`applyNutrientFlux` debits P/K pools from runoff (`agronomy-field-weather.ts:310-317`) and `applyErosionSoilDebit` moves soil mass with an organic-matter/nutrient debit (`soil.ts:1303`, `agronomy.ts:1010-1018`). `soilMemoryYieldFactor` (`yield.ts:365`) and grading multipliers (`crop-completion.ts`) carry the degraded soil into settled yield; harvest export is capped by the available pool. `lat.md/crops.md#Yield and harvest` and `lat.md/crops.md#Soil` document these channels.

## What is broken or missing for an agent
Observation collapses stand-level and field-level soil loss into `soilLostKgHa` (`observe-views.ts:1562`, `observability.ts:2317`), so an agent cannot attribute a yield debit to erosion versus stand disturbance.

## Fix
Publish `standSoilLostKgHa` and `fieldErosionLossKgHa` separately (`findings-and-fixes.md#F3`).

## Evidence
[S] source-verified; no golden/reference regeneration [A].

## Renewal (current source)

Stage is functional but observation remains lossy: `observability.ts:2376-2384` still sums stand and field soil loss into one `soilLostKgHa` key, so the agent cannot attribute the settled yield debit to erosion (finding F2). The debit mechanics themselves (`applyNutrientFlux`, `applyErosionSoilDebit`, `soilMemoryYieldFactor`) are live.
