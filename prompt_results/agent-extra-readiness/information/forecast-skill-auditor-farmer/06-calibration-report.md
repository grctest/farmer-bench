# Stage 6 - Calibration report

Verdict: **works** across all promised variables; it resolves weather truth
under a different regime than the forecast producer used.

## What the stage promises

`forecastCalibrationReport` scores all promised variables, not just weather.

## What the code does

- `src/farmbench/engine/marketing-plan.ts#forecastCalibrationReport` (465-...):
  - skips targets in the future (475-479);
  - for `price`, resolves the realized close via the injected resolver
    (481-489) and skips while no close exists;
  - otherwise resolves weather via `weatherForRunDay` (491-506);
  - computes absolute error, squared error and a Brier score for
    `rainProbability` (508-525);
  - aggregates MAE/RMSE/bias/Brier per variable (`byVariable`, 527-578).
- Callers: `submit_forecast` (info-economy.ts:1282-1289), `get_forecast_calibration`
  (1343-1350) and `get_value_of_information` (info-value.ts:152-158), each with
  `cachedPriceResolver(state.market?.closeHistory)`.
- Interval coverage: `forecastIntervalCoverageAllVariables`
  (marketing-plan.ts:627-690) covers weather and price intervals; the
  weather-only `forecastIntervalCoverage` is retained as
  `legacyIntervalCoverage` (info-economy.ts:1310-1318; info-value.ts:158-170).

## What works

- Price forecasts are scored in the same report as weather forecasts, with
  per-variable metrics and a mixed-unit flag.
- Pending is explicit: a forecast with no recorded close is counted as pending,
  not scored against a guess (488).

## What is missing

- The calibration truth resolver is called without the run climate
  (`forecastCalibrationReport(..., seed, resolver)` at all three call sites), so
  `weatherForRunDay` falls back to the seed-derived regime, while the forecast
  was generated under the plain `normal` regime (FC-01). Scores are computed
  against a different weather process.
- Same-day targets can score against already-known weather (FC-03).

Runtime: **not re-probed**.
