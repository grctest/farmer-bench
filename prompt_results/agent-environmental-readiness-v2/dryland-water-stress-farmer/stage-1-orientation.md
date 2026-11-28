# Stage 1 — Orientation

**Verdict: Exposed and reachable, but incomplete for a moisture-aware plan.**

## Design intent

`lat.md/weather.md#Field weather` expects rainfall and ET demand legible before a dry spell lands.

## Traced caller chain

`get_field_status`/`get_climate` → `buildObservation` → `projectFieldBlocks` (`observe-views.ts:1645+`) and `projectWeatherView` (`:1435-1510`).

## What works (evidence)

- [source-verified] Observation carries `soilWaterMm`, rain accumulators, `etDeficitFactor`, `waterStressKyStage` (`observe.ts:713-824`).
- [source-verified] `get_climate` is registered (`advanced-systems.ts:1794`) but absent from fallback JSON.

## What is broken or missing for an AI agent (evidence)

- [source-verified] No ETa/ETm/demand fields or multi-day dry-spell outlook in `FieldObservation`.
- [source-verified] No `waterStressAlerts()` source with `enablingTool: plant_field`; observation uses `dailyWeather`, not `weatherForRunDay`.

## How to fix

- Add flux/outlook fields and a `waterStressAlerts()` source; add `get_climate` to fallback JSON; use regime-aware weather in observation.
