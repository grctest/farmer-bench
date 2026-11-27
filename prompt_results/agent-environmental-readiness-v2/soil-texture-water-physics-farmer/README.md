# Soil-texture water physics farmer — agentic-readiness audit (batch-004, source-first)

**Overall verdict: PARTIALLY READY.** Texture genuinely sets field capacity, wilting point, hydraulic conductivity and ponding behavior, and those values reach the public field-status tool. The central defect is that the production soil-water update omits the `hours` seam, so a rain event infiltrates at a flat 50 mm cap rather than at the texture-limited rate the docs advertise. Live water stress is the stage-weighted ET-deficit path; `soil.waterStress` is advisory.

**Lens:** inherent texture → field capacity, wilting point, infiltration, conductivity, irrigation need and drought risk; 365-day fixed seed, public tool surface. No live model provider invoked. All claims are **source-verified**; **no runtime probe was run**.

## Stage documents

1. [Field soil texture orientation](stage-1-field-soil-texture-orientation.md)
2. [Infiltration of a rain event](stage-2-infiltration-of-a-rain-event.md)
3. [Water holding and stress onset](stage-3-water-holding-and-stress-onset.md)
4. [Trafficability and irrigation decisions](stage-4-trafficability-and-irrigation-decisions.md)
5. [Yield and profit](stage-5-yield-and-profit.md)
6. [Findings and fixes](findings-and-fixes.md)

## Design docs read

`lat.md/crops.md` (Soil, Crop development, Yield and harvest), `lat.md/land-water.md` (Water rights, Irrigation timing), `lat.md/enterprise-economics.md`, `lat.md/weather.md` (Daily weather, Field weather), `lat.md/tool-domains.md`, `lat.md/tool-catalog.md`, root `README.md`.

## Key source anchors

- `src/farmbench/engine/soil.ts#createSoil`:189, `#fieldCapacityMmForTexture`:263, `#wiltingPointMmForTexture`:268, `#hydraulicConductivityMmPerHour`:273, `#infiltrationCapacityMm`:292, `#drainageRateMmPerHour`:300, `#updateSoilWithFlux`:491 (no-hours cap `:501-508`), `#waterStress`:620, `#plantAvailableWaterFraction`:334, `#isTrafficable`:630.
- `src/farmbench/engine/agronomy-field-weather.ts#settleFieldWeatherAndSoil:266-272` — production call without `hours`; texture used for ponding at `:326-330`.
- `src/farmbench/engine/observe-views.ts:1846-1862` — exposed texture, capacities, conductivity, infiltration.
- `src/farmbench/engine/yield.ts#WATER_STRESS_KY`:190, `#etDeficitYieldFactor`:293; `src/farmbench/engine/soil-grading.ts#soilClassYieldMultiplier`:79, applied at `src/farmbench/engine/crop-completion.ts:750, 947-949`.

## What works
Texture-derived water limits are real and exposed; water holding drives live ET-deficit stress; trafficability gates work.

## What is broken or missing
Texture-limited infiltration is bypassed in production (`hours` omitted); `waterStress` is advisory; no texture counterfactual profit proof.
