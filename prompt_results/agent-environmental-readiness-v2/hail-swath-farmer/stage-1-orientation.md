# Stage 1 — Orientation (wind, field locations, threat)

## What the agent needs

The agent must see wind direction, field locations and a hail threat before an event.

## What works

- `dailyWeather` publishes `windMs`/`windDirectionDeg`; `set_field_microclimate` (`tools/registry/quotes.ts:949-1041`) can persist a field centroid (`locationM`, bounded ±5000 m) and `hailRiskMultiplier` (0–3). [source-verified]
- `FieldObservation` publishes `hailDamagePct` and `locationM`; `observe-alerts.ts:1029-1034` emits a hail-damage alert with `enablingTool: 'get_field_microclimate'`. [source-verified]
- Docs: `lat.md/weather.md#Weather and climate#Field weather`, `lat.md/spatial-realism.md#Spatial realism#Field zones`, `lat.md/tool-catalog.md#Observation and memory`. [source-verified]

## What is broken or missing

- **H-04 (Medium-High→Medium, partial):** no `get_hail_outlook` tool; `FieldObservation` has `hailDamagePct` but no predicted band/width/offset; `get_climate` is absent from `input-schema-fallbacks.json`. The new alert tool improves post-event scouting but not pre-event exposure. [source-verified]

## How to fix

Add `get_hail_outlook` publishing per-field swath intensity and predicted damage from wind/geometry; add `get_climate` to fallback JSON.

## Renewal (current source)

Stage is partly functional: wind, field centroid and `hailDamagePct` are published, and `observe-alerts.ts:1029-1034` emits a hail-damage alert with an enabling tool (former H-04 resolved). No pre-event `get_hail_outlook` exists (F4).
