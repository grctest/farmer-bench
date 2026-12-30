# 01 — Orientation

Does the agent see continuous wind speed, direction, and neighbour locations before it books a spray?

## What the agent can call

- `get_observation` (`src/farmbench/tools/registry/observe.ts:328`) returns `weather.windMs` and `weather.windDirectionDeg` from the regime-aware resolver, and per-field `fields[].sprayStop` / `driftGeometry` (`src/farmbench/engine/observe-views.ts:5786`, `:1068`).
- `get_field_status` (`src/farmbench/tools/registry/observability.ts:504`) returns per-field `driftGeometry` (`windMs`, `windDirectionDeg`, `bufferM`, `setbackM`, `nearestTargetDistanceM`, `depositionFactor`, `windTowardSensitive`, `enablingTool`) at `src/farmbench/engine/observe-views.ts:1068`.
- `get_drift_risk` (`src/farmbench/tools/registry/community.ts:1950`) returns the continuous `driftComplaintRisk`, a `sprayDriftDecision`, the crop neighbour list, `waterSetback`, and the full neighbour table (`distanceKm`, `bearing`) — this is the only read that shows neighbour bearings and distances together.
- Forecasts: `weather.forecastBand` and `sprayStop.forecastBand` publish a `windMs` p10/p50/p90 band (`src/farmbench/engine/observe-alerts.ts:2406`).
- `get_climate` (`src/farmbench/tools/registry/advanced-systems.ts:3007`) reports the multi-year regime only — **not** daily wind.

## What works (`runtime-probed`, seed `wind-drift`, day 1)

- `get_observation` returned `weather.windMs = 2.5`, `weather.windDirectionDeg = 206`; `fields[0].sprayStop.driftBand = { risk: 0.229, tolerance: 0.35, band: "moderate" }` with a next-day `forecastBand.windMs` p10/p50/p90.
- `get_field_status` returned per-field `driftGeometry`: `{ windMs: 2.5, windDirectionDeg: 206, bufferM: 30, setbackM: 30, nearestTargetDistanceM: 0.4, depositionFactor: 0.339, windTowardSensitive: false }`.
- `get_drift_risk` exposed all seven neighbours with `distanceKm` and cardinal `bearing` (Hansen 0.8 km N, Orchard 1.2 km E, Apiary 0.6 km W, Cedar Creek 0.4 km S, …).
- Nothing in this stage is missing at the "can I see it" level.

## What is broken or missing

1. **`driftGeometry.nearestTargetDistanceM` is in kilometres, not metres** (`src/farmbench/engine/observe-views.ts:1125`: `nearestTargetDistanceM: nearest?.distanceKm ?? null`). The probe shows `0.4` for the 0.4 km creek while the same object is named `...M`. An agent that converts "0.4 m" into a setback decision is off by 1000×. **Medium.**
2. **`get_drift_risk` is undocumented.** No `lat.md` doc names it, yet it is the only tool that returns neighbour bearings and the only one whose description advertises the planned-buffer mitigation. `lat.md/tool-catalog.md` and `lat.md/tool-domains.md` should describe it under the observation/community group. **Low/Medium.**
3. **Forecast wind is speed-only.** `WeatherForecast` has `windMs` but no `windDirectionDeg` in its published band (`src/farmbench/engine/weather.ts:264`). An agent can see *how hard* tomorrow will blow but not *which way*, so it cannot plan a downwind-away spray day in advance. **Medium.**
4. **Enabling-tool hint points at the wrong tool.** `driftGeometry.enablingTool` is hard-coded `manage_work_windows` (`src/farmbench/engine/observe-views.ts:1133`) and `sprayStop.enablingTool` falls back to `manage_work_windows`; neither points at `get_drift_risk`, the tool that actually returns the risk value. **Low.**
5. **`get_field_status` has no top-level `weather` block** — wind must be read from the per-field `driftGeometry` (which is fine, but only field-scoped; there is no farm-level weather read beyond `get_observation`). **Low (design note).**

## Fixes

- Rename or rescale the field: `nearestTargetDistanceM: nearest === undefined ? null : Math.round(nearest.distanceKm * 1000)` (`src/farmbench/engine/observe-views.ts:1125`), or rename to `nearestTargetDistanceKm`.
- Publish a direction band on the forecast: add `windDirectionDeg` (point + interval) to `WeatherForecast.confidence` and `publishedForecastBand`.
- Point `driftGeometry.enablingTool` at `get_drift_risk` and `sprayStop.enablingTool` at `get_drift_risk` when `driftBand` is present.
- Add `get_drift_risk` to the community/observation section of `lat.md/tool-catalog.md`.

