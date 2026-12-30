# Infiltration of a rain event

## Scope

Rain enters at texture-limited capacity and the excess runs off.

## What works

- `updateSoilWithFlux` caps infiltration at `infiltrationCapacityMm(texture, organicMatterPct) * hours`, with `runoff = precipMm - infiltrated` (`src/farmbench/engine/soil.ts#updateSoilWithFlux`). `infiltrationCapacityMm` is `hydraulicConductivityMmPerHour(texture, organicMatterPct) * 2` (`#infiltrationCapacityMm`, `#hydraulicConductivityMmPerHour`).
- The former flat 50 mm event cap is gone: `agronomy-field-weather.ts#settleFieldWeatherAndSoil` passes `hours: 6` with `precipMm = localWeather.precipMm / 4`, so texture capacity reaches live soil water.
- Runoff is carried as surface ponding into the next event (`pondingMmFromRunoff`) and drives P/K runoff and erosion when a field is managed (`runoffForField`, `phosphorusPotassiumRunoffKgHa`).
- The texture ordering is real: sand has ~69 times the infiltration capacity of clay at the same organic matter.

## What is broken or missing for an agent

1. **Texture-limited runoff is effectively unreachable.** The production event is `daily rain / 4` over `hours: 6`, so a texture's daily infiltration ceiling is `24 × infiltrationCapacityMm`. At 3% organic matter that is 1483 mm/day for sand and 148 mm/day for clay. The weather generator caps a day at `MAX_DAILY_PRECIP_MM = 150`, and across seeded years 1–5 the largest daily rain is 11.0 / 57.4 / 40.9 / 13.3 / 48.2 mm. Runtime sweep: **0 mm runoff on every texture for all five seeds**; even a synthetic 150 mm day produces 0.0 mm on sand–clay_loam and only 0.4 mm on clay. The mechanic is wired but dead in practice.
2. **Drainage rate is not used to recede soil water.** `updateSoilWithFlux` removes water above field capacity with a texture-independent `excessWaterMm * (1 - retention) * hoursScale`. `drainageRateMmPerHour` is only used inside `pondingMmFromRunoff`, and has no production caller outside `soil.ts`, so sand does not dry faster than clay after the same rain. (See stage 4.)
3. **Rain is zeroed under the drought event.** `settleFieldWeatherAndSoil` sets `precipitationMm = drought ? 0 : localWeather.precipMm / 4`, so a drought event stops infiltration entirely. That is by design, but it further narrows the window in which texture-limited runoff could ever be observed.

## Evidence

- Evidence class: `source-verified` + `runtime-probed`.
- Runtime: `updateSoilWithFlux` at `hours: 6` for daily rain 50/100/150 mm on all six textures; `weatherForRunDay` max daily precipitation over seeds 1–5.
- Source: `src/farmbench/engine/soil.ts#updateSoilWithFlux`, `#infiltrationCapacityMm`, `#hydraulicConductivityMmPerHour`, `src/farmbench/engine/agronomy-field-weather.ts#settleFieldWeatherAndSoil`, `src/farmbench/engine/weather.ts#MAX_DAILY_PRECIP_MM`.

## Status

- Outcome: **wired, not exercised** — the texture-limited infiltration path is correct in code but never produces runoff under the shipped weather.

