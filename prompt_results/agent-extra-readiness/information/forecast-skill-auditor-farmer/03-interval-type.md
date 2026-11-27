# Stage 3 — Interval type

Does `ForecastInterval` carry the documented confidence bounds and variable identity?

## What works

- `ForecastInterval` (`src/farmbench/engine/weather.ts:132-136`) is exactly `{ p10, p50, p90 }` — the documented bounds. `WeatherForecast.confidence` labels each band by variable name (`tMinC`, `tMaxC`, `precipMm`, `et0Mm`, `solarMj`, `windMs`, `relativeHumidityPct`, lines 139-152). **[source-verified]**
- `ForecastSubmission` carries a separate `variable: ForecastVariable` and optional `p10`/`p90` (`src/farmbench/engine/info-state.ts:136-148`) for the scoring path. **[source-verified]**

## What is broken / missing

- `ForecastInterval` itself has **no variable identity field**. Variable identity lives either in the parent object's key name or in `ForecastSubmission.variable`. A generic consumer holding a bare `ForecastInterval` cannot tell which variable it describes, contrary to the stage-3 requirement as phrased. **[source-verified]**

## Fix

Add `readonly variable?: 'tMinC'|'tMaxC'|...` to `ForecastInterval` and populate it in `forecastInterval` call sites (or document that identity is only structural via `WeatherForecast.confidence` keys).
