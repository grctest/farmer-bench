# Stage 1 — Orientation

**Question**: before planting, can the agent see recent rain, soil temperature, and trafficability through public tools?

## What works (source-verified + runtime-probed)

- Runtime probe (seed 1) confirms `get_field_status`, `get_climate`, `get_observation`, and `get_replant_advice` are all in `providerVisibleTools()`.
- `src/farmbench/tools/registry/observability.ts:564,580-583` publishes `trafficabilityReason`, `rainMmLast24h`, `rainMmLast48h` per field; `observe-views.ts:1761,1834-1835` publishes the same in observations.
- `lat.md/weather.md#Forecasts`: `forecastWeather` / `forecastWeatherWithConfidence` are derived views of `dailyWeather` with p10/p50/p90 bands and skill-limited error scaling — the agent can plan a rain-prone window rather than guess.
- `src/farmbench/engine/soil.ts#soilTrafficabilityReason` (lines 462-472) returns `frozen` (<2 °C), `saturated` (available-water or WFPS over cap), else `trafficable`; `#isTrafficable` delegates to it.

## What is broken / missing

- `rainMmLast24h`/`rainMmLast48h` are written to a field only at **night** (`agronomy.ts:1060-1062` spreads `nextFieldRainAccumulator` only when `completedClock.phase === 'night'`). A morning observation therefore reports the previous night's accumulator, not the just-realized day's rain. The crusting computation in `crop-zones.ts#cropWeatherStress` compensates by adding `dayRainMm` itself, but the observation tool does not — an agent reading `get_field_status` in the morning sees a stale 24/48 h window.
- No dedicated "soil crust risk" field is published in `get_field_status`; the agent must infer it from rainfall plus soil texture (`lat.md/spatial-realism.md` per-field variation). `get_replant_advice` does compute `crustLossPct` on demand (stage 4).

## Fix

Surface an explicit `crustRain48hMm`/`crustRisk` projection in `observe-views.ts` derived from the same `cropWeatherStress` window, or update rain accumulators at every phase rather than only night. Keep the published numbers derived from the engine, not recomputed in the tool.
