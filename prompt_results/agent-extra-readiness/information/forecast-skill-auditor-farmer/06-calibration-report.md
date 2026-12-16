# Stage 6 — Calibration report

Question: does `forecastCalibrationReport` score all promised variables, not just weather?

## What works

- `src/farmbench/engine/marketing-plan.ts#forecastCalibrationReport` scores past submissions only (`targetAbsolute > currentAbsolute` skipped), resolves price forecasts against recorded nightly closes via `cachedPriceResolver(closeHistory)`/`realizedMarketPriceCents`, and aggregates MAE, RMSE, bias, Brier score and per-variable metrics with `mixedUnits` flagged (source-verified, lines 466–620).
- `forecastIntervalCoverageAllVariables` scores weather intervals by variable and price intervals against the same realized close, publishing `legacyIntervalCoverage` separately.

## What is broken or missing

- Weather truth ignores the run's persisted climate regime: `forecastCalibrationReport` calls `weatherForRunDay({ seed, yearIndex, day })` with no `climate`, and every live caller (`submit_forecast` line ~1315, `get_forecast_calibration` line ~1376, `info-value.ts` line ~152) passes no climate either. The optional `climate` parameter is never supplied, so in a non-neutral regime the forecast is scored against a different weather sequence than the one the run executed (F3).
- The weather branch is not exhaustive: `tMaxC`/`tMinC`/`precipMm` are handled explicitly and every other non-price variable falls into `precipMm > 0 ? 100 : 0`. Today the union has only `rainProbability` left, but adding a variable would silently score it as rain (F4).

## Evidence

- Source-verified: `marketing-plan.ts` lines 466–520; call sites in `info-economy.ts` and `info-value.ts`.
