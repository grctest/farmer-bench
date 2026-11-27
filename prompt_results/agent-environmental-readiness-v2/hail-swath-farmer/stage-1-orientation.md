# Stage 1 — Orientation

See [README.md](README.md) for the verdict. This stage asks whether an AI agent can see wind direction, field locations, and a hail threat before deciding where to scout/replant.

## What works

- `get_field_status` (`src/farmbench/tools/registry/observability.ts:184`, rows at :220-310) returns per-field `locationM`, `microclimate.hailRiskMultiplier` and post-event `hailDamagePct`; `get_field_microclimate` (`src/farmbench/tools/registry/observability.ts:980-1050`) returns resolved field location, local weather and a work-window verdict. Both are registered through the single registry ([[lat.md/tool-catalog#Observation and memory]]).
- `buildObservation` projects the same fields: `FieldObservation.locationM` and `microclimate` at `src/farmbench/engine/observe-views.ts:1230-1266`, with `hailDamagePct` at :1286-1288 and the interface at `src/farmbench/engine/observe.ts:160-173`. `weather.windMs` and `relativeHumidityPct` are in `src/farmbench/engine/observe-views.ts:1000-1008`.
- A post-damage alert is published by `src/farmbench/engine/observe-alerts.ts:828-835` (`crop:hail:<field>` with `enablingTool: 'get_field_microclimate'`), and alert-named tools are promoted into the 200-name prompt slice in `src/farmbench/providers/prompt.ts:282-293` ([[lat.md/remediation-state#Agent observability]]).
- A seed-1 pure-function probe confirms real, variable wind: speeds `2.0–11.9 m/s`, 221 distinct directions, and field centroids differ (`fieldLocationFromId`, `src/farmbench/engine/weather.ts:1132`).

## What is broken / missing for an agent

1. **No wind direction on the observation surface.** `weatherView` (`observe-views.ts:1000-1044`) exposes `windMs` but not `windDirectionDeg`; `get_field_microclimate` local weather (:1026-1034) exposes only `windMs`; `get_weather_forecast` (`src/farmbench/tools/registry/observe.ts:427-500`) publishes a wind-speed confidence band but no bearing. The agent cannot reconstruct which fields sit under the swath from what it can read.
2. **No hail forecast/threat.** Neither `get_climate`, `get_weather_forecast`, nor `buildObservation` carries a hail probability or swath threat. Damage is only visible after the event (`hailDamagePct`), so scouting/replant can only be reactive.
3. **Exposure multiplier is read-only.** `microclimate.hailRiskMultiplier` is surfaced (:1260-1262) but no tool or opening scenario writes it; `fieldWeatherProfileForField` defaults it to 1 (`weather.ts:679`).

## How to fix

- Add `windDirectionDeg` to `weatherView` in `observe-views.ts:1000` and to the `localWeather` projection in `observability.ts:1026`; add it to the forecast data in `registry/observe.ts:460-490`.
- Add an optional `hailRiskPct` / swath-bearing interval to `forecastWeatherWithConfidence` (`weather.ts#forecastWeatherWithConfidence`) and surface it through `get_weather_forecast` and an `observe-alerts.ts` pre-storm alert naming `get_field_microclimate`.
- Either add a tool that writes `field.microclimate.hailRiskMultiplier` (neutral default 1 to keep standard hashes stable, [[lat.md/architecture#Rulesets and comparability]]) or stop advertising it as an agent lever in `FieldObservation`.
