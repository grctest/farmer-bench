# Stage 3 — Interval type

Question: does `ForecastInterval` carry the documented confidence bounds and variable identity?

## What works

- `src/farmbench/engine/weather.ts#ForecastInterval` is `{ variable?, p10, p50, p90 }`; `forecastInterval` stamps `variable` when supplied (`tMinC`, `tMaxC`, `precipMm`, `et0Mm`, `solarMj`, `windMs`, `relativeHumidityPct` for the live `WeatherForecast.confidence` map) (source-verified, lines 180–235 and 1751–1775).
- `tightenForecastInterval` preserves `variable` and re-clamps the tails.

## What is broken or missing

- `variable` is optional even though every live construction supplies it; an interval without it cannot be attributed when logged. Fix: make it required, or default it from the key at the `WeatherForecast.confidence` construction site.

## Evidence

- Source-verified: `weather.ts` lines 180–235, 700–730, 1751–1795.
