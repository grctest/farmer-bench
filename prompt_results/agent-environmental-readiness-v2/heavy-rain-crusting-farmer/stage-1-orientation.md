# Stage 1 — Orientation (heavy-rain crusting farmer)

A fixed-seed agent first reads recent rain, soil temperature and trafficability through the observation surface before choosing a planting window.

## What works
`get_field_status` and `get_climate` are present in the canonical tool registry; `buildObservation` publishes `rainMmLast24h`, `rainMmLast48h`, `soilTexture`, `pondDepthMm`, `trafficabilityReason`, `seasonPrecipMm` and `seasonAnchorGapMm` (`lat.md/weather.md#Daily weather`, `lat.md/crops.md#Soil`, `src/farmbench/engine/observe-views.ts:1518-1622`). The calibrated Ames anchor and Gamma bands drive `dailyWeather` (`src/farmbench/engine/weather.ts:322-406`), and a seed-1 probe produced 875.6 mm annual rain with 4 days at or above 25 mm — enough crusting-intensity events.

## What is broken or missing for an agent
The rain accumulators are written only when `completedClock.phase === 'night'` (`src/farmbench/engine/agronomy.ts:1042-1044`). A morning read after a heavy overnight rain therefore shows the previous night's accumulator, not the rain that just fell. There is no field-scoped crust-risk read that publishes the same `crustRain48hMm` window the engine uses at settlement.

## Fix
Publish a derived `crustRain48hMm` on `FieldObservation` computed by the same window as `cropWeatherStress` (`src/farmbench/engine/crop-zones.ts:1438-1443`), and advance the accumulator each phase or expose the pending day's rain separately.

## Evidence
[SRC] source-verified; [RT] runtime-probed (seed-1 weather series). No provider invoked, no source or lat.md modified.

## Renewal (current source)

Stage is functional for the crust decision: `buildObservation` (`src/farmbench/engine/observe-views.ts`) publishes rain, texture and trafficability, and `dailyWeather` (`weather.ts`) supplies crusting-intensity events. The former orientation gap is closed for the agent's crust read because `get_replant_advice` now derives loss from `stand.crustRain48hMm` (`tools/registry/observability.ts:2585`) rather than the night-only `field.rainMmLast48h`.
