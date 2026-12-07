# Stage 1 - Orientation

Does `get_field_status` / `get_climate` show humidity, rainfall and
leaf-wetness or infection-pressure indicators?

## What works

- The weather view publishes `relativeHumidityPct` (with the neutral fallback),
  wet-state fields and regime context
  (`src/farmbench/engine/observe-views.ts:1719-1766`).
- Field status and zone detail publish `leafWetnessHours` from the persisted
  stand (`src/farmbench/tools/registry/observability.ts:647`, `:664`,
  `:2825-2826`).
- Scouting/advisory output publishes `leafWetnessHours`, `degreeDayShare`,
  `economicThreshold` and a `pressureSource` (`degree_day` vs
  `persisted_infection`) (`src/farmbench/tools/registry/field-work-advisory.ts:257-275`).
- `pestForecastAlerts` surfaces a next-day pressure alert with the enabling
  tool (`src/farmbench/engine/observe-alerts.ts:1879-1944`, wired at
  `observe-views.ts:3429`).

## What is broken or missing

- The generated schema-fallback table (`src/farmbench/tools/input-schema-fallbacks.json`)
  could not be searched with grep because individual JSON records exceed the
  tool's record limit; the TS bridge only exposes environment aliases
  (`input-schema-fallbacks.ts:15-22`). So I cannot confirm from here that a
  `humidityPct` argument is accepted on every spray/scout verb; the handlers
  read it through typed inputs instead.
- `infectionPressure` is not published on the field status view directly; the
  agent sees wetness and alerts but must infer pressure or call scouting.

## Fix

- Add `infectionPressure` to the field status payload beside
  `leafWetnessHours`.
- Split the fallback JSON into per-tool records so it is searchable and
  reviewable.
