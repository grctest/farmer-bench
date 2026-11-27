# Stage 6 — Calibration report

Does `forecastCalibrationReport` score all promised variables, not just weather?

## What works

- `forecastCalibrationReport` (`src/farmbench/engine/marketing-plan.ts:398-450`) iterates all submissions and branches on `isPriceForecastVariable` (line 413): price uses the resolver with `subjectId`, target year/day and seed (414-419); weather uses `dailyWeather(seed, targetDay)` (423-433). MAE/RMSE/bias/Brier are computed for every verified submission. **[source-verified]**
- Live callers: `get_forecast_calibration` (`src/farmbench/tools/registry/info-economy.ts:1195`), `submit_forecast` response (`info-economy.ts:1146`) and `get_value_of_information` (`src/farmbench/tools/registry/info-value.ts:109`). **[source-verified]**

## What is broken / missing

- **Interval coverage is weather-only.** Both read paths filter `variable !== 'price'` before calling `forecastIntervalCoverage` (`info-economy.ts:1151-1173,1200-1213`) and publish `intervalCoverageScope: 'weather'`. A price forecast submitted with `p10`/`p90` is scored for point error but its interval is never checked. **[source-verified]**
- If a price submission were passed to `forecastIntervalCoverage` directly, the fallback branch maps any non-`tMaxC`/`tMinC`/`precipMm` variable to `precipMm > 0 ? 100 : 0` (`src/farmbench/engine/weather.ts:1469-1478`) — meaningless for price. **[source-verified]**
- `get_value_of_information` passes *all* submissions to `forecastIntervalCoverage` (`info-value.ts:114-118`) without the price filter, so that one read path can publish a nonsensical price coverage figure. **[source-verified]**

## Fix

Give `forecastIntervalCoverage` a resolver parameter like `forecastCalibrationReport` and score price intervals against replayed closes; apply the same filter/scope consistently in `info-value.ts` and `info-economy.ts`.
