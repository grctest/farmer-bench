# Stage 4 — Calibration

**Question:** does `forecastCalibrationReport` score price accuracy against the
recorded nightly close as well as weather outcomes?

## What the source shows

- `src/farmbench/engine/marketing-plan.ts#forecastCalibrationReport` branches on
  `isPriceForecastVariable`: price submissions resolve through the price
  resolver (close history), weather submissions through `weatherForRunDay`.
  Each verified submission yields an error record with `absoluteError`,
  `squaredError` and (rain only) `brierScore`.
- Aggregates include overall and `byVariable` MAE, RMSE, bias and Brier, plus
  `mixedUnits: true` when more than one variable is verified.
- `#forecastIntervalCoverageAllVariables` scores weather intervals per year and
  price intervals per submission through `p10 <= actual <= p90`, returning
  `coverage` or `null` when nothing verified.
- Both tools pass `cachedPriceResolver(state.market?.closeHistory)`, so the
  scored close is the persisted one.

## Verdict

**Works.** Price calibration is real and uses the same close the sale path
reads. Weather-only legacy coverage survives as `legacyIntervalCoverage`.

## Evidence

Source-verified: `engine/marketing-plan.ts#forecastCalibrationReport`,
`#forecastIntervalCoverageAllVariables`; `tools/registry/info-economy.ts`.
