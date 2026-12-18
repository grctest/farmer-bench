# Stage 3 — Interval type: does `ForecastInterval` carry the documented bounds and identity?

## Documented contract

`lat.md/weather.md#Forecasts`: `ForecastInterval` and `WeatherForecast` define forecast shape; the band is p10/p50/p90 with a variable identity; `publishedForecastBand` copies every variable of a `WeatherForecast` into p10/p50/p90.

## Source-verified trace

- `src/farmbench/engine/weather.ts#ForecastInterval` (`:180-185`): `{ variable?: ForecastVariable; p10; p50; p90 }`. **Bounds are required and correct; `variable` is optional.**
- `engine/weather.ts#WeatherForecast.confidence` (`:227-235`) declares seven intervals: `tMinC`, `tMaxC`, `precipMm`, `et0Mm`, `solarMj`, `windMs`, `relativeHumidityPct`. `forecastWeatherWithConfidence` (`:707-728`) constructs all seven through `forecastInterval(..., 'variableName')`, so **every live interval does carry `variable`**.
- `engine/weather.ts#forecastInterval` (`:1751-1769`) only emits `variable` when the argument is supplied; `tightenForecastInterval` (`:1778-1794`) preserves it when present.
- `tools/registry/observe.ts#coarsenForecastInterval` (`:118-128`) returns `{p10,p50,p90}` **without `variable`**, so the free-tier published bands lose the identity.
- `engine/observe-alerts.ts#PublishedForecastBand` (`:2056-2060`) and `#publishedBand` (`:2081-2087`) likewise drop `variable`, but the enclosing `PublishedForecastBandDay` (`:2066-2079`) names each variable as a property key, so identity survives structurally in the published day object.

## What works

- At runtime, intervals produced by `forecastWeatherWithConfidence` always carry the documented p10/p50/p90 and a `variable` string; no inverted interval is published. Consumers can read the bounds directly.

## What is broken / missing for an AI agent

- **Type-level weakness (`ForecastInterval.variable?`)**: the identity is optional even though all seven live constructions supply it. A consumer narrowing on `variable` cannot rely on it, and the coarsening/ publication helpers legitimately drop it.
- Not a runtime failure today; ranked LOW.

## Fix

Make `variable` required on `ForecastInterval` and fill it from the confidence-map key at construction; propagate it through `coarsenForecastInterval` and `publishedBand` so an interval never loses its identity. If keeping it optional is deliberate for the published display form, split `ForecastInterval` (identity required) from `PublishedForecastBand` (display-only) rather than sharing a loose type.
