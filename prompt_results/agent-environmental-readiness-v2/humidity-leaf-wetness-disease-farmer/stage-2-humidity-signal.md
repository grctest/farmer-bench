# Stage 2 — Humidity signal

**Verdict: Functional.**

## Design intent

`lat.md/weather.md#Daily weather` expects a real relative humidity distinct from a neutral default.

## Traced caller chain

`relativeHumidityForDay(seed, day, weather)` (`weather.ts:413-444`) → `DailyWeather.relativeHumidityPct`.

## What works (evidence)

- [runtime-probed] RH 46.5–86.8% on seed 1; `NEUTRAL_RELATIVE_HUMIDITY_PCT=65` is only a fallback.
- [source-verified] A separate humidity RNG coordinate keeps temperature draws bit-identical.

## What is broken or missing for an AI agent (evidence)

- [source-verified] Observation falls back to neutral when `todayWeather` is undefined (`observe-views.ts:1488-1489`).

## How to fix

- Populate `todayWeather` from `weatherForRunDay` so observation never silently defaults.
