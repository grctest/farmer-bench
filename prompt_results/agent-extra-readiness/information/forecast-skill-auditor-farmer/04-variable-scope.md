# Stage 4 — Variable scope

**Question:** does `ForecastVariable` cover every variable the docs promise, including price?

## What works (suspicion rejected)

- The prompt's suspected seam — "`ForecastVariable` is weather-only, blocking price forecasts" — is **false in current source**. `src/farmbench/engine/info-state.ts#ForecastVariable` is `'tMaxC' | 'tMinC' | 'precipMm' | 'rainProbability' | 'price'`. `src/farmbench/engine/marketing-plan.ts#createForecastSubmission` validates a crop subject for `price`, `submit_forecast` enforces the same (`registry/info-economy.ts:1051`), and `forecastCalibrationReport` scores price against replayed closes. **[source-verified]**

## What is broken / missing

- **F3 (LOW, residual):** `WeatherForecast.confidence` publishes seven bands (`tMinC`, `tMaxC`, `precipMm`, `et0Mm`, `solarMj`, `windMs`, `relativeHumidityPct` — `weather.ts:143-151`), but `ForecastVariable` accepts only five. Four published bands (`et0Mm`, `solarMj`, `windMs`, `relativeHumidityPct`) can be seen but never submitted or scored. **[source-verified]**

## How to fix

- Extend `ForecastVariable` with the four missing variables and add realized-value branches in `marketing-plan.ts#forecastCalibrationReport` and `weather.ts#forecastIntervalCoverage`, or explicitly document those four bands as display-only.
