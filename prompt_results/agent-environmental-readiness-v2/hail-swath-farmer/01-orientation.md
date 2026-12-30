# 01 — Orientation

Stage 1 of the operational loop: `get_field_status`, `get_climate`, forecast reads; does the agent see wind direction, field locations, and a hail threat?

## What the agent can see

| Signal | Surface | Status |
|---|---|---|
| Wind direction | `get_observation.weather.windDirectionDeg`; `get_observation.fields[].driftGeometry.windDirectionDeg`; `get_weather_forecast.forecasts[].point.windDirectionDeg` | **visible** (`runtime-probed`, P1) |
| Wind speed | same, plus `get_field_microclimate.localWeather.windMs` | visible |
| Field location | `get_observation.fields[].locationM`; `get_field_microclimate.profile.locationM` | visible on those tools only |
| Hail exposure multiplier | `get_field_microclimate.profile.hailRiskMultiplier`; `get_observation.fields[].microclimate.hailRiskMultiplier` | visible |
| Hail threat (pre-event) | — | **missing** |
| Hail damage (post-event) | `get_field_status.hailDamagePct` / `hailReplantRecommended`; `get_observation` alerts | visible (only after damage) |

### Why it is only partial

- `get_field_status` (`src/farmbench/tools/registry/observability.ts:504`) has no `locationM`, no `weatherOutlook` and no hail threat field. Its only hail keys are the post-event `hailDamagePct` and `hailReplantRecommended` (`observability.ts:745`). An agent that only calls its primary field tool never learns the wind or where its fields sit.
- `get_field_microclimate` (`observability.ts:2531`) resolves the microclimate profile and `locationM`, but its `localWeather` object is built from `{tMinC, tMaxC, precipMm, windMs}` — `windDirectionDeg` is dropped even though `weatherForField` returns the regional direction (`weather.ts:961`). The hail alert text even points here (`observe-alerts.ts:1594`).
- There is **no pre-event hail threat**. `events.ts#createEventSystem` inserts a hail event only at its trigger tick, so `get_events` shows nothing until onset; only the manual `arm_disaster_campaign` produces a `watch`/`warning` stage beforehand (P2). Neither `get_field_status`, `get_field_microclimate`, `get_observation.weatherOutlook` nor `get_weather_forecast` exposes a hail probability or swath centreline.
- `get_climate` returns `{regime: null, history: []}` in year 0 (P1); the comparison language in the prompt ("a hail threat") cannot be answered from climate either.
- Field location is derived from the field id (`weather.ts#fieldLocationFromId`: FNV hash → ±5,000 m centroid) and never published by `get_field_status`, so an agent cannot reason about swath placement before it discovers `get_observation`.

## Score for the stage

**Partial.** Wind direction and per-field exposure are observable, but the hail threat and field geometry are not surfaced on the tools the agent is most likely to call first.

## Fixes

1. Add `locationM`, `microclimate` and `weatherOutlook` to every `get_field_status` row, reusing `observe-views.ts#projectFieldBlocks` / the observation builder (same fix recorded in the sibling spatial-rain audit F-05).
2. Include `windDirectionDeg` in `get_field_microclimate.localWeather` (`observability.ts:2531`) and a `hailSwathRisk` hint computed from `hailSwathIntensity` + the forecast wind on the next hail-eligible day.
3. Add a pre-event hail outlook (probability + directional band) via `forecastWeatherWithConfidence` or a `get_hail_outlook` tool so the agent can pre-position scouting rather than react after onset.
4. See [findings-and-fixes.md](findings-and-fixes.md) F-04 and F-10.
