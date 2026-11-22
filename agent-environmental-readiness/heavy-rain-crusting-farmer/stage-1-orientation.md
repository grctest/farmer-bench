# Stage 1 — Orientation

Before planting, the agent needs to see recent rain, soil moisture and temperature, trafficability, and the weather outlook. The read surface is largely healthy: field and forecast reads are live and phase-safe, but there is no "recent rain" view and no crust/emergence signal anywhere in the observation, so the agent cannot tell that a crusting risk has materialised.

## What works

- `get_field_status` / `get_fields` expose `id`, `acres`, `trafficable`, `soilWaterMm`, `soilTemperatureC`, `gddAccrued`, and crop `id`/`stage` for each field. The `FieldObservation` shape is at `src/farmbench/engine/observe.ts:172-187` and its builder at `:670-690`; the tools are registered in `src/farmbench/tools/registry/observability.ts#observabilityToolEntries`. [[lat.md/crops#Soil]] [[lat.md/tool-catalog#Observation and memory]]
- `field.trafficable` is genuinely simulated, not a static flag: the agronomy tick recomputes it from `isTrafficable(cropNutrients.soil)` (plus tile-drainage reopening and flood events) at `src/farmbench/engine/agronomy.ts:789-802` and writes it into field state at `:859`. `isTrafficable` (`src/farmbench/engine/soil.ts:448-456`) returns false when soil is below 2 °C or when `(waterMm − wiltingPoint)/(fieldCapacity − wiltingPoint) ≥ 0.95`, so a post-rain soaking really does block field work. [[lat.md/land-water#Drainage]]
- `get_weather_forecast` is registered (`src/farmbench/tools/registry/observe.ts:412`) and returns multi-day `forecastWeatherWithConfidence` intervals with sensor-driven narrowing (`observe.ts:440-475`); its fallback schema exposes `days` and `field_id` (`input-schema-fallbacks.json`, `tools.get_weather_forecast`). [[lat.md/weather#Forecasts]]
- `get_climate` is a live read-only tool (`src/farmbench/tools/registry/advanced-systems.ts:1615-1642`) returning the active regime, bounded history, catalog definition, and last update. The wet regime multiplies regional precipitation by 1.45 (`src/farmbench/engine/weather.ts:624-628`). [[lat.md/weather#Climate regimes]]
- `get_observation` publishes pending inputs, work orders, notices, deadlines, opportunities and alerts (`src/farmbench/engine/observe.ts#buildObservation`; [[lat.md/tools#Observations]]), and `get_action_capacity` reports crew/machine slots.

## What is broken or missing for an AI agent

- **No recent-rain readout.** `FieldObservation` has `soilWaterMm` but no `rainMmLast24h` / `rainMmLast48h`, and `buildObservation` has no weather or precipitation view (its alert sources at `observe.ts:930-960` are work-order plus ~30 domain alert functions, none agronomic-weather). The agent sees the *state* of the soil but not the *event* that caused it, so it cannot distinguish "crusting rain yesterday" from "irrigated last week."
- **The trafficability reason is dead.** `soilTrafficabilityReason` (`src/farmbench/engine/soil.ts:322-326`) and its alias `trafficabilityReason` (`:342`) have no production callers; the agent gets a boolean `trafficable` but never `'saturated'` vs `'frozen'` vs `'trafficable'`. This is the documented "explains a blocked field" helper in [[lat.md/crops#Soil]].
- **Wetness thresholds elsewhere are unreachable (F-04).** Every crust-adjacent wet-soil gate tests `soil.saturation > 0.85` or `>= 0.99`, but `soil.saturation` is a texture constant of 0.415–0.51 (`soil.ts:88-130`). Orientation therefore cannot warn that those mechanics are live, because they are not.
- No tool surfaces crust risk. `get_field_status` shows stage and soil water but no emergence percentage, stand population, or crust alert — see [[lat.md/tool-domains#Schema fallbacks]] for how the provider-facing surface is assembled.

## How to fix

- Add `rainMmLast24h`, `rainMmLast48h`, `emergedPlantsPerAcre`, `targetPopulationPerAcre`, and `trafficabilityReason` to `FieldObservation` (`observe.ts:172-187`) and populate them in the builder at `:670-690`; the rain accumulator should be a small bounded field seam fed by `weatherForRunDay`.
- Return `soilTrafficabilityReason(field.soil)` from `get_field_status` and include it in the work-order rejection data when a field is blocked.
- Add a `crustingAlerts()` source to `buildObservation` (`observe.ts:930-960`) so a heavy-rain-within-48h-on-a-loam-field surfaces before the stand is lost, with `enablingTool` pointing at the replant/assessment path.

## Evidence

Source-verified: `observe.ts:172-187,670-690,930-960`; `agronomy.ts:789-802,859`; `soil.ts:88-130,322-326,342,448-456`; `observe.ts:412,440-475` tool registry; `advanced-systems.ts:1615-1642`. Runtime dispatcher probe unavailable (environment EIO), see folder README.
