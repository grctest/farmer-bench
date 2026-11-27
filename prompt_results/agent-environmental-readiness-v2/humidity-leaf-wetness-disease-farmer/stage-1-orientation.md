# Stage 1 — Orientation

See [README.md](README.md). This stage asks whether the agent sees humidity, rainfall, and leaf-wetness/infection-pressure indicators.

## What works

- `Observation.weather.relativeHumidityPct` and `precipMm` are published at `src/farmbench/engine/observe-views.ts:1007-1011`; `get_weather_forecast` returns humidity point/confidence (`src/farmbench/tools/registry/observe.ts:427-500`). [[lat.md/weather#Daily weather]]
- `get_field_status` returns `leafWetnessHours` and `infectionPressure` on each field row (`src/farmbench/tools/registry/observability.ts:~300`), backed by `FieldObservation` declarations at `src/farmbench/engine/observe.ts:170-171` and projection at `src/farmbench/engine/observe-views.ts:1280-1285`.
- `observe-alerts.ts:859-865` emits a leaf-wetness disease alert (`crop:disease:<field>`) with `enablingTool:'get_spray_stop_status'` when `infectionPressure ≥ 0.5`; alert-named tools are promoted into the prompt slice (`src/farmbench/providers/prompt.ts:282-293`).
- `get_field_microclimate` exposes local rain/humidity context (`registry/observability.ts:980-1050`).

## What is broken / missing for an agent

1. `weatherView` carries `isWetDay`/`pWetTomorrow` only when present (`observe-views.ts:1009-1014`); there is no dedicated `leafWetnessHours`/`infectionPressure` section beyond the per-field projection, so the agent must read each field row.
2. `get_climate` (`src/farmbench/tools/registry/advanced-systems.ts`) exposes regime/history only, not crop disease pressure.

## How to fix

Optionally add a compact `diseasePressure` summary to `Observation.weather` (max/mean across fields) and an alert that names both `scout_field` and `manage_greenhouse` where applicable; current per-field exposure is otherwise sufficient for the 7-stage loop.
