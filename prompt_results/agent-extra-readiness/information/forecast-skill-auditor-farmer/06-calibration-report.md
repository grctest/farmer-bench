# Stage 6 — Calibration report

**Question:** does `forecastCalibrationReport` score all promised variables, not just weather?

## What works

- `src/farmbench/engine/marketing-plan.ts#forecastCalibrationReport` scores all five `ForecastVariable` values (including `price` against replayed market closes) with MAE, RMSE, bias and Brier; `get_forecast_calibration` spreads the full report into its payload (`registry/info-economy.ts:1195-1215`). `lat.md/marketing-channels.md#Marketing plans` promises exactly this. **[source-verified]**

## What is broken / missing

- **F1 (MEDIUM, residual):** interval coverage is weather-only. Both read paths filter price out — `weatherSubmissions = submissions.filter(entry => entry.variable !== 'price')` (`info-economy.ts:1151-1152,1200-1201`) — and publish `intervalCoverageScope: 'weather'` (`info-economy.ts:1173,1213`). `src/farmbench/engine/weather.ts#forecastIntervalCoverage:1447` has no price resolver and maps any non-weather variable to a rain-probability proxy. `src/farmbench/tools/registry/info-value.ts#get_value_of_information:114` passes *all* submissions with no filter, so it can publish a meaningless "price coverage" number. A price forecast's `p10`/`p90` is therefore never genuinely scored. **[source-verified]**

## How to fix

- Parameterize `forecastIntervalCoverage` with a `resolveRealized` function (reuse `forecastCalibrationReport`'s price resolver in `marketing-plan.ts`), score price intervals against replayed closes, and apply one consistent filter/scope in both `info-economy.ts` and `info-value.ts` (publish `intervalCoverageScope: 'all'` or per-variable scopes).
