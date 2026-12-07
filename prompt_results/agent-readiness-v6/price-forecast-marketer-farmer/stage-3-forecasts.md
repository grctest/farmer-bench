# Stage 3 — Forecasts

Goal: `submit_forecast variable=price` and `get_forecast_calibration`; verify
subject/date/value validation, bounded retention, deterministic close replay, MAE/RMSE/bias,
and whether accuracy changes anything beyond a descriptive score.

## Evidence matrix

| Gate | Result | Evidence |
| --- | --- | --- |
| Exposed | Pass | `submit_forecast` (`src/farmbench/tools/registry/info-economy.ts:1146`), `get_forecast_calibration` (`info-economy.ts:1317`) |
| Reachable | Pass | phase `*`; price subject validated against `state.market` (`info-economy.ts:1176-1189`) |
| Executed | Pass (source) | `createForecastSubmission` validates then persists (`marketing-plan.ts:331-421`) |
| Effective | Partial | accuracy only feeds the descriptive calibration report; no settlement or market mutation consumes the score |
| Observable | Pass | MAE/RMSE/bias/Brier, per-variable metrics, interval coverage (`info-economy.ts:1291-1308,1340-1356`) |
| Settled/durable | Pass (source) | submissions retained newest `FORECAST_SUBMISSION_LIMIT` = 500 (`marketing-plan.ts:40-41`) |
| Repeatable | Pass | deterministic replay; same catalog/seasonal path |

## Trace

- **Tool/schema:** `submit_forecast` (`variable`, `subjectId`/`cropId`, `targetYearIndex`,
  `targetDay`, `horizonDays`, `value`, `p10`, `p90`); `get_forecast_calibration`
  (`includeErrors`).
- **Registration:** orders 84 and 84.5 in `infoEconomyToolEntries`.
- **Handler:** `submitForecast` and `getForecastCalibration` closures.
- **Engine mutation:** appends to `info.forecastSubmissions` and `state.forecasts`.
- **Scheduler/Night caller:** none; verification is on-demand against `clock`.
- **Persisted state/invariants:** submissions are append-only with a 500-entry tail.
- **Observation/alert:** calibration report returned inline.
- **Ledger/NAV:** none; forecasts cost nothing.
- **Source symbols:** `createForecastSubmission`, `forecastCalibrationReport`,
  `forecastIntervalCoverageAllVariables`, `cachedPriceResolver`,
  `realizedMarketPriceCents`.
- **Evidence class:** source-verified.

## Notes

- Price forecasts are scored only after the target day's close is recorded; the resolver
  reads `state.market.closeHistory` through `cachedPriceResolver` (`info-economy.ts:1272`).
- `createForecastSubmission` rejects past targets, non-finite values, half intervals and
  out-of-order bounds (`marketing-plan.ts:345-407`).
- Accuracy is descriptive: `forecastCalibrationReport` does not feed any decision,
  contract or settlement path. This matches the documented "provisional estimates ...
  never change farm physics" description.
- Boundary defect: the horizon-derived target day is not wrapped across the year
  boundary (PFM-01).
- Replay-fallback divergence: PFM-05.

Verdict for this stage: **partially functional** (validation and scoring work; the score
has no economic effect and a year-boundary input defect remains). Runtime: not re-probed.
