# Stage 3 - Forecasts (submit, calibrate)

Verdict: **Partially functional** - one Critical retention defect. Evidence class: **source-verified**; runtime not re-probed.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | pass | `submit_forecast` and `get_forecast_calibration` are single entries in `src/farmbench/tools/registry/info-economy.ts#infoEconomyToolEntries`, domain `observe`, phase `*`. |
| Reachable | pass | A price forecast needs a crop subject with a positive market quote in this run; the rejection lists `priceForecastSubjects(state.market)`. |
| Executed | pass | `src/farmbench/engine/marketing-plan.ts#createForecastSubmission` validates date, value, interval order, price positivity and crop subject; the handler appends to `state.forecasts` and `state.info.forecastSubmissions`. |
| Effective | partial | `src/farmbench/engine/marketing-plan.ts#forecastCalibrationReport` scores MAE/RMSE/bias and interval coverage, but no engine decision or settlement consumes the score (see PFM-08). |
| Observable / recoverable | pass | The submit response returns the submission, pending count and calibration; invalid input returns `VALIDATION_ERROR` with a field and reason and does not mutate state. |
| Settled / durable | **fail** | `FORECAST_SUBMISSION_LIMIT` is 500 (`marketing-plan.ts:41`) and both appends use `.slice(-FORECAST_SUBMISSION_LIMIT)` (`info-economy.ts:1312`, `:1335`), while `src/farmbench/engine/state/invariants-sensing-marketing-water.ts#assertForecasts` rejects more than `MAX_ROUND5_ENTRIES = 400` (`:66`, `:314`). The 401st submission persists 401 records and the next validated tick throws. |
| Repeatable / economical | fail | The crash makes a second full cycle unsafe once 400 forecasts accumulate. |

## Trace

- Public tool/action: `submit_forecast {variable, value, subjectId|cropId, targetYearIndex, targetDay|horizonDays, p10?, p90?}`; `get_forecast_calibration`.
- Registration/availability: `infoEconomyToolEntries`; no phase lock.
- Handler: `info-economy.ts` `invoke` - id is `FC-<year>-<day>-<n>` from the current submission count.
- Engine mutation: `createForecastSubmission` -> `toForecastRecordState` -> `state.forecasts`; `state.info.forecastSubmissions`.
- Night caller: none for scoring; market closes are replayed deterministically by `forecastCalibrationReport` through `cachedPriceResolver(state.market.closeHistory)`.
- Persisted state/invariants: `src/farmbench/engine/state/invariants-sensing-marketing-water.ts#assertForecasts` (bound 400) versus the writer's bound 500.
- Observation/alert: `buildObservation` projects `forecastSubjects`/`forecastCount`/`forecastSpreadPct` (resolved item PFM-07).
- Ledger/NAV: none - forecasts are free and never settle.
- Exact symbols: `FORECAST_SUBMISSION_LIMIT`, `createForecastSubmission`, `forecastCalibrationReport`, `assertForecasts`, `MAX_ROUND5_ENTRIES`.

## Notes

- Price-forecast subject validation is present (`isPriceForecastSubject`), so an unknown crop is refused before mutation.
- Deterministic close replay uses the same recorded `closeHistory` the live market wrote; cross-year targets are bounded by `PRICE_HISTORY_MAX_DAYS = 3650`.
- The retention mismatch is PFM-01 in findings-and-fixes.md.
