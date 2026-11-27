# Stage 1 — Orientation

See [README.md](README.md). This stage asks whether the agent sees continuous wind speed, direction, and neighbour locations.

## What works

- `Observation.weather.windMs` and `relativeHumidityPct` are published at `src/farmbench/engine/observe-views.ts:1006-1008`; `get_field_microclimate` returns per-field local wind (`src/farmbench/tools/registry/observability.ts:1026-1034`); `get_weather_forecast` returns wind speed with a confidence band (`src/farmbench/tools/registry/observe.ts:460-490`).
- `get_community` publishes neighbours with `distanceKm`, `bearing`, `sensitiveCrop`, `kind`, and `standing` through `community.ts#communityReport` (`:197-213`). [[lat.md/community-welfare#Community standing]]
- A seed-1 pure-function probe: wind spans `2.0–11.9 m/s` with 221 distinct bearings, so the continuous drivers are real and cross the 5 m/s knee.
- `get_drift_risk` is registered (`src/farmbench/tools/registry/community.ts:739-768`) and returns `windMs`, `windDirectionDeg`, `driftComplaintRisk` and the neighbour list; `get_spray_stop_status` (`src/farmbench/tools/registry/observability.ts:1327-1384`) returns a work-window verdict plus a stop-rule breach check.

## What is broken / missing for an agent

1. **Wind direction is absent from every observation/read path.** `weatherView` (`observe-views.ts:1000-1044`), `get_field_microclimate` local weather (`observability.ts:1026-1034`) and `get_weather_forecast` (`registry/observe.ts:427-500`) expose only `windMs`. The engine derives direction from `dailyWeather(...).windDirectionDeg` internally, but the agent cannot see it.
2. **`get_drift_risk` substitutes a constant bearing.** `registry/community.ts:749` uses `numberArg(input, 'windDirectionDeg', 225)` — default 225° regardless of the seed's actual wind — while `windMs` defaults to the real `weather.windMs`. An agent that omits the direction gets a risk number for the wrong bearing; one that supplies it has no way to know the true value.
3. `communityReport.bearing` is cardinal-only (`north/east/south/west`), limiting distance/bearing reasoning to 4 directions.

## How to fix

- Add `windDirectionDeg` to `weatherView`, `get_field_microclimate.localWeather`, and the forecast data; default `get_drift_risk`'s direction to `dailyWeather(seed, state.clock.day).windDirectionDeg` instead of 225.
- Replace cardinal `NeighbourState.bearing` with degrees or neighbour coordinates, keeping a cardinal display alias for compatibility.
