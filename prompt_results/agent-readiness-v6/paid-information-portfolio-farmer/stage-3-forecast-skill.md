# Stage 3 - Forecast skill

A submitted forecast is scored against realised weather or price with a published horizon.

## Evidence matrix

| Gate | Status | Evidence |
| --- | --- | --- |
| Exposed | Pass | `submit_forecast`, `get_forecast_calibration` (`info-economy.ts:1146-1359`) |
| Reachable | Pass | Price forecasts require a crop subject with a positive market quote (`info-economy.ts:1176-1189`) |
| Executed | Pass | Submission persisted in `info.forecastSubmissions` and `state.forecasts` (`info-economy.ts:1262-1289`) |
| Effective | Pass | [[src/farmbench/engine/marketing-plan.ts#forecastCalibrationReport]] skips future targets (`targetAbsolute > currentAbsolute`, line 478) and scores price against recorded closes via [[src/farmbench/engine/marketing-plan.ts#realizedMarketPriceCents]] (line 481-488) |
| Observable | Pass | MAE, RMSE, bias, Brier and interval coverage returned |
| Settled | Pass (advisory) | No cash/NAV effect; calibration is a read-only skill readout |
| Repeatable | Pass | `FORECAST_SUBMISSION_LIMIT` bounds retained submissions |

## Trace

- Tool/schema: `submit_forecast` (variable, subjectId/cropId, targetYearIndex, targetDay or horizonDays, value, optional p10/p90).
- Handler: `info-economy.ts:1152-1311`.
- Engine: `createForecastSubmission`, `forecastCalibrationReport`, `forecastIntervalCoverageAllVariables`.
- Persisted state: bounded submission list.
- Observation: calibration report with horizon gate (target must be reached before scoring).
- Ledger/NAV: none.
- Source symbol: [[src/farmbench/engine/marketing-plan.ts#forecastCalibrationReport]]. Evidence class: **source-verified**.

Forecast scoring is functional and honestly read-only. It does not by itself convert skill into a marketing decision.
