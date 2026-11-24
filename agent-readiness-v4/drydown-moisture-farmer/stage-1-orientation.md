# Stage 1 — Orientation

The agent must see field moisture estimates, humidity-driven drydown and wet-holding clocks before cutting.

## Intended behavior

`lat.md/crop-operations#Hauling and storage` and `lat.md/weather#Field weather` describe humidity/VPD inputs to drydown and a visible wet-holding clock.

## What works now (source-verified)

- `get_field_status` (`src/farmbench/tools/registry/observability.ts:158-192`) returns soil water/temp, GDD, crop stage, history and `stoneLoad` (`:192`).
- Weather/humidity reads (`get_weather_forecast`, `relativeHumidityForDay` in `src/farmbench/engine/weather.ts`) are reachable, and `src/farmbench/tools/registry/storage.ts#estimate` reports crop-specific safe moisture (`storage.ts:1001`).

## What is broken or missing now

- **D-01:** no `predictedHarvestMoisturePct`, drydown rate or safe-harvest window in `get_field_status` or `buildObservation`; the only real estimate is computed inside harvest settlement (`src/farmbench/engine/crop-completion.ts`), after the cut.

## Exact fixes

1. Export a read-only cut-window estimate from `crop-completion.ts#estimateHarvestMoisture` and add the moisture fields to `getFieldStatus` + a `moisture` observation view with `dry_batch`/`aerate` enabling hints.

*v3 fixed-seed probes were not re-run in v4; current state is source-verified.*
