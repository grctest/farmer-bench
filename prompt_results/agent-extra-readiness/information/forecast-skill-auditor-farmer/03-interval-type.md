# Stage 3 — Interval type

**Question:** does `ForecastInterval` carry the documented confidence bounds and variable identity?

## What works

- `src/farmbench/engine/weather.ts#ForecastInterval:132-136` carries `p10`, `p50`, `p90` — the documented 80% bounds promised by `lat.md/weather.md#Forecasts`. `WeatherForecast.confidence:143-151` keys each interval by variable name (including `tMinC`, `tMaxC`, `precipMm`, `et0Mm`, `solarMj`, `windMs`, `relativeHumidityPct`). **[source-verified]**

## What is broken / missing

- **F2 (MEDIUM, residual):** the bare `ForecastInterval` type is only `{p10,p50,p90}`; it has no `variable` discriminant. Identity is encoded structurally in the containing object's key or in `ForecastSubmission.variable` (`src/farmbench/engine/info-state.ts`), never in the interval itself. A standalone interval cannot be attributed to a variable — relevant when an agent submits `p10`/`p90` for a price forecast and the coverage scorer must know which variable it describes. **[source-verified]**

## How to fix

- Add `readonly variable?: ForecastVariable` to `src/farmbench/engine/weather.ts#ForecastInterval` and set it at each `forecastInterval(...)` call site in `forecastWeatherWithConfidence`.
