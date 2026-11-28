# Stage 1 — Orientation

**Verdict: Exposed/reachable, but post-loss only.**

## Design intent

`lat.md/weather.md#Daily weather` expects humidity/rain and wetness/infection indicators legible before loss.

## Traced caller chain

`get_field_status`/`get_climate` → `buildObservation` → `projectWeatherView`/`projectFieldBlocks` (`observe-views.ts:1435-1510,1645+`).

## What works (evidence)

- [runtime-probed] Seed-1 RH 46.5–86.8%; `relativeHumidityPct` in the weather view (`observe-views.ts:1488-1489`).
- [source-verified] `leafWetnessHours`/`infectionPressure` in `FieldObservation` (`observe.ts:809`).

## What is broken or missing for an AI agent (evidence)

- [source-verified] No `infectionPressureForecast`, `economicThreshold` or `sprayRecommendation`; `get_climate` absent from fallback JSON.
- [source-verified] Weather view uses `dailyWeather`, not `weatherForRunDay`.

## How to fix

- Add forecast pressure/threshold/recommendation with `enablingTool: scout_field`; use regime-aware weather; add `get_climate` to fallback JSON.
