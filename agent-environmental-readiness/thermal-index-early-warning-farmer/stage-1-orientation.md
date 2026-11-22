# Stage 1 — Orientation

The agent needs to see daily weather, the two thermal indices, danger thresholds, and herd exposure before deciding to act. Raw weather is reachable, but the index/threshold/exposure layer the persona depends on does not exist in the observation at all.

## What works

- `get_weather_forecast` is live (`src/farmbench/tools/registry/observe.ts:412-493`) and returns up to seven days of per-day `tMinC`, `tMaxC`, `windMs`, `precipMm`, and `relativeHumidityPct` intervals with sensor-driven confidence narrowing. These are exactly the inputs needed to compute THI (`tMaxC` + RH) and wind-chill (`tMinC` + `windMs`). [[lat.md/weather#Forecasts]]
- The engine actually generates those fields each seeded day: `DailyWeather` (`src/farmbench/engine/weather.ts:24-41`) includes `tMinC:26`, `tMaxC:27`, `windMs:31`, and `relativeHumidityPct:40`; `dailyWeather` (`:103-148`) derives humidity via `relativeHumidityForDay` (`:157-187`) and applies calibrated Ames anchors. [[lat.md/weather#Daily weather]]
- `get_observation` (`src/farmbench/tools/registry/observe.ts:251`) publishes the farm summary built by `buildObservation` (`src/farmbench/engine/observe.ts:667`), and `get_herd_status` (`src/farmbench/tools/registry/foundation.ts:71`) publishes per-herd `head`, `healthPct`, care-due reasons, and neglect flags from `careStatus` ([[lat.md/livestock#Herds]]). The agent can therefore see *that* a herd exists and its current health, but not why.

## What is broken or missing for an AI agent

- **No index, threshold, or exposure field in observation.** `FieldObservation` (`observe.ts:172-188`) carries `soilTemperatureC` (a crop soil temperature), not air temperature, heat index, or wind-chill. `HerdObservation` (`observe.ts:192-209`) carries `head`, `healthPct`, `feedReserveKg`, `waterReserveL`, `productUnits`, `avgWeightKg`, `lactationDay`, `breeding`, and `calvingDue` — no `thi`, `windChill`, `heatDanger`, `coldDanger`, or exposure band. The agent cannot orient on the very quantity its strategy is built around.
- **No thermal alert source.** `buildObservation`'s alert assembly (`observe.ts:936-966`) unions ~35 domain alert functions (`wildlifeAlerts`, `herdHealthAlerts`, `forageAlerts`, `workWindowAlerts`, `predationAlerts`, …); none is a thermal/heat/cold warning. The only weather-adjacent alert is a work-order `paused_weather` status (`:896,915-916`), unrelated to herd danger.
- **Exposure is implicit.** Whether a herd is outdoors, in a windbreak, or in a barn lives in `herd.shelterKind` (set by `manage_livestock action=shelter`), but nothing reports it together with a current danger band, so the agent cannot judge exposure versus threshold.
- The raw forecast is skill-limited and carries no threshold metadata: the agent must guess both the index formula and the danger cutoff, because the engine's own cutoffs are never published.

## How to fix

- Add a compact `thermal` view to `Observation` in `buildObservation` (`observe.ts:667`) with per-herd `thi`, `windChill`, `heatDanger`, `coldDanger`, `threshold`, and `shelterKind`, derived from the current day's `DailyWeather` (`weather.ts#dailyWeather`) and the engine's canonical index helpers.
- Add a `thermalAlerts()` source to the alert list (`observe.ts:936-966`) that fires on an approaching threshold crossing (not after mortality), with `enablingTool` pointing at `manage_livestock action=shelter`.
- Publish the actual thresholds and index definitions alongside the alert, so the agent does not have to reverse-engineer arbitrary constants.

## Evidence

Source-verified: `observe.ts:172-188,192-209,667,896,915-916,936-966`; `registry/observe.ts:251,412-493`; `registry/foundation.ts:71`; `weather.ts:24-41,103-148,157-187`; `livestock.ts#updateLivestock`. Runtime dispatcher probe unavailable (environment EIO), see folder README.

[[lat.md/simulation#Phase clock]] [[lat.md/tools#Observations]] [[lat.md/tool-catalog#Observation and memory]]
