# Wet-soil nitrogen loss farmer — agentic-readiness audit (batch-004, source-first)

**Overall verdict: PARTIALLY READY.** Mineralization, denitrification and leaching are genuinely computed and applied to real nitrate/ammonium pools inside `updateSoilWithFlux`, and tile drainage changes the saturation that drives them. Two gaps block a loss-aware operation: `wetSpringRetention` is advisory only (the fertilize work order applies it with retention 1), and `nutrientMassBalance`/`assertNutrientMassBalance` have no production caller — the agent cannot reconcile the budget through tools. Observation exposes only mineralization and denitrification, not leaching.

**Lens:** rainfall-driven N loss (mineralization, denitrification, leaching) rewriting the fertility budget; 365-day fixed seed, public tool surface. No live model provider invoked. All claims are **source-verified**; **no runtime probe was run**.

## Stage documents

1. [Soil N pool orientation](stage-1-soil-n-pool-orientation.md)
2. [Weather-driven mineralization](stage-2-weather-driven-mineralization.md)
3. [Wet-spring denitrification and leaching](stage-3-wet-spring-denitrification-and-leaching.md)
4. [Drainage interaction](stage-4-drainage-interaction.md)
5. [Mass-balance reconciliation](stage-5-mass-balance-reconciliation.md)
6. [Yield and profit](stage-6-yield-and-profit.md)
7. [Findings and fixes](findings-and-fixes.md)

## Design docs read

`lat.md/crops.md` (Soil, Nutrients and fertilizer), `lat.md/nutrient-herd-detail.md` (Uptake shapes, Timing and retention), `lat.md/land-water.md` (Drainage, Irrigation timing), `lat.md/weather.md` (Daily weather, Field weather), `lat.md/tool-domains.md`, `lat.md/tool-catalog.md`, root `README.md`.

## Key source anchors

- `src/farmbench/engine/soil.ts#SOIL_NITROGEN_BASELINES`:101, `#createSoil`:189, `#dailyNitrogenMineralizationKgHa`:793, `#dailyDenitrificationLossKgHa`:844, `#updateSoilWithFlux`:491, `#nutrientMassBalance`:902, `#assertNutrientMassBalance`:1003.
- `src/farmbench/engine/agronomy-field-weather.ts#settleFieldWeatherAndSoil`:68 — tile drainage `:257-265`, soil flux `:266-272`, runoff `:297-317`.
- `src/farmbench/engine/nutrient-timing.ts#wetSpringRetention`:32; used only at `src/farmbench/engine/nutrient-recommendations.ts:356`.
- `src/farmbench/engine/crop-operations.ts:259-263` — 3-arg `fertilizerNutrientApplication` (retention defaults to 1).
- `src/farmbench/engine/observe-views.ts:1659-1661` (`soilNitrateKgHa`), `:1863-1886` (`nitrogenProcessFlux`, no leaching).

## What works
Warm/wet days move N: mineralization and denitrification are computed in `updateSoilWithFlux` (`:563-610`) and applied to `ammoniumNitrogenKgHa`, `nitrateNitrogenKgHa` and `nitrogenKgHa`; leaching draws from the same pool (`:562, 579-582`).

## What is broken or missing
`wetSpringRetention` never reaches a fertilizer application; `assertNutrientMassBalance` is never invoked; the observation `nitrogenProcessFlux` omits leaching; no published fixed-seed year proves keeping N out of loss pathways pays.
