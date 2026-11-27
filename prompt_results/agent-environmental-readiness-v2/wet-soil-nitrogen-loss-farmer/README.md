# Wet-soil nitrogen loss farmer — agentic-readiness audit (v2, original analysis)

**Verdict: Partially ready.** Mineralization, denitrification and leaching are genuinely live in the soil flux driven by real weather, and N pools are observable with an enabling `get_nitrogen_balance`. The remaining core gap is **three settled-path disconnects**: tile drainage never enters the live soil-water update (its `dailyTileDrainageMm` seam has only test callers), wet-spring retention is advisory-only rather than applied to fertilizer settlement, and the mass-balance helpers have no production caller.

**Lens:** saturated warm soils mineralize, denitrify and leach nitrate so rainfall-driven N loss rewrites the fertility budget; 365-day, fixed-seed, public tool surface. No live model provider was invoked.

## Stage docs

1. [Soil N pool orientation](stage-1-soil-n-pool-orientation.md)
2. [Weather-driven mineralization](stage-2-weather-driven-mineralization.md)
3. [Wet-spring denitrification and leaching](stage-3-wet-spring-denitrification-and-leaching.md)
4. [Drainage interaction](stage-4-drainage-interaction.md)
5. [Mass-balance reconciliation](stage-5-mass-balance-reconciliation.md)
6. [Yield and profit](stage-6-yield-and-profit.md)

## Key design docs

- `lat.md/crops.md#Soil` — mineral N pools, mineralization, leaching.
- `lat.md/nutrient-herd-detail.md#Timing and retention` — wet-spring retention.
- `lat.md/land-water.md#Drainage` — drainage interaction with N loss.
- `lat.md/weather.md#Daily weather` — rain-driven saturation.
- `lat.md/tool-domains.md`, `lat.md/tool-catalog.md` — fertilize work orders, soil-test/observation tools.

## Key source symbols

- `src/farmbench/engine/soil.ts#updateSoilWithFlux` (:438), `#dailyNitrogenMineralizationKgHa` (:741), `#dailyDenitrificationLossKgHa` (:792), `#waterFilledPoreSpace` (:351), `#nutrientMassBalance` (:834), `#assertNutrientMassBalance` (:935), `#accumulateNitrogenProcessFlux` (:919), `#SOIL_NITROGEN_BASELINES` (:101).
- `src/farmbench/engine/agronomy-field-weather.ts:203-233` — live soil flux and runoff.
- `src/farmbench/engine/nutrient-timing.ts#wetSpringRetention` (:32), `#wetSpringRetentionFromHistory` (:88).
- `src/farmbench/engine/nutrient-recommendations.ts#fallNitrogenAssessment` (:274) — advisory-only consumer.
- `src/farmbench/engine/crop-operations.ts:206-230` — fertilize settlement (no retention factor).
- `src/farmbench/engine/tile-drainage.ts#dailyTileDrainageMm` (:136), `#tileDrainageForSoilWater` (:153), `#drainageNightEffects` (:607, test-only).
- `src/farmbench/tools/registry/observability.ts#getNitrogenBalance` (:1220), `getNutrientStatus` (:1171); `get_field_status` (:184).

## What works

- N mineralization and denitrification/leaching really move pools each tick from weather-derived soil temperature and **dynamic** pre-drain WFPS (no static saturation constant).
- N state and the anaerobic gate are exposed with enabling tools before loss.
- P/K runoff and erosion also debit N/P/K pools in the same tick.

## What is broken / missing

- Tile drainage coefficient is not passed into `updateSoilWithFlux` (`agronomy-field-weather.ts:203-211`); `dailyTileDrainageMm`/`drainageNightEffects` are test-only.
- `wetSpringRetention` is consumed only by `fallNitrogenAssessment` (advisory), not by `applyFertilizerCompletion` (`crop-operations.ts:206-230`).
- `nutrientMassBalance` / `assertNutrientMassBalance` / `accumulateNitrogenProcessFlux` have no production callers.
- Denitrification's 0.60 WFPS gate is borderline reachable on the loam opening (field capacity ≈ WFPS 0.50, aggressive gravity drainage).

See [findings-and-fixes.md](findings-and-fixes.md).
