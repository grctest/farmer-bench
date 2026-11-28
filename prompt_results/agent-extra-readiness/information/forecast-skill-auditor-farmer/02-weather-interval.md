# Stage 2 — Weather interval

**Question:** does `forecastWeatherWithConfidence` produce calibrated intervals that age toward the realized day?

## What works

- `src/farmbench/engine/weather.ts#forecastWeatherWithConfidence` wraps the point estimate in p10/p50/p90 bands using `CENTRAL_80_Z = 1.28155`. `forecastErrorScale(horizonDays) = 0.05 + 0.12 * horizonDays` widens bands with horizon; `forecastInterval` raises p90 to at least p10 after physical floors, so no inverted interval is published. **[source-verified]**
- Live callers: `src/farmbench/engine/observe-views.ts`, `observe-alerts.ts`, `src/farmbench/tools/registry/info-advice.ts`, `src/farmbench/engine/observe.ts`, `src/farmbench/tools/registry-work-order-harvest.ts`. The interval is a consumed derived view, not dead code. **[source-verified]**
- `src/farmbench/engine/weather.ts#tightenForecastInterval` narrows a band by a sensor scale factor without clipping a negative temperature p10 to zero (`lat.md/weather.md#Forecasts`). **[source-verified]**

## What is broken / missing

- No residual gap in interval generation. **[source-verified]**

## How to fix

- None at this stage.
