# Stage 3 — Forecast skill

Claim class: source-verified.

## Evidence matrix

| Gate | Verdict | Evidence |
|---|---|---|
| Exposed | Pass | `submit_forecast` (`info-economy.ts:1067-1225`), `get_forecast_calibration` (`:1229-1265`), `get_value_of_information` (`tools/registry/info-value.ts:79-190`) |
| Reachable | Pass | Free (no cash/hours gate); validation: variable enum, price needs priced crop subject (`:1097-1107`), p10≤p90 finite (`:1142-1160`), `createForecastSubmission` range checks (`engine/marketing-plan.ts:303ff`) |
| Executed | Pass | Appends submission (ids `FC-y-d-n`, capped/sliced `FORECAST_SUBMISSION_LIMIT` `:1186-1206`), mirrored to `state.forecasts` |
| Effective | **Read-only** | Tool description states forecasts "never change farm physics" (`:1072`). Scoring exists (`forecastCalibrationReport` `marketing-plan.ts:402ff`: MAE/RMSE/bias/Brier vs deterministic weather + replayed closes; `forecastIntervalCoverage*`) but no handler consumes a good forecast to alter sale/input decisions. Agent must manually submit advice values — no helper binds `signalRef`→forecast |
| Observable/recoverable | Pass | Calibration reported at submit time and via `get_forecast_calibration` (errors sliced 10 unless `includeErrors`); pending counted, never guessed |
| Settled/durable | Pass (no settlement) | Submissions persist in infoNetwork; no ledger entry (free by design) — portfolio cost sits in stage-1 purchases, forecasts themselves unbilled |
| Repeatable/economical | Partial | Unlimited free resubmission incl. post-hoc horizons? `createForecastSubmission` rejects past target dates (lat `marketing-channels.md#Marketing plans`); still no cost/score stake, so skill signal is unenforced |

## Trace

`submit_forecast` → `createForecastSubmission` (persist) → `forecastCalibrationReport(submissions, clock, seed)` recomputed per read (replayed closes keyed by seed) → observation slices (`observe-views.ts:1466-1476` marketing slice) enablingTool `sell_spot`. No Night caller, no ledger/NAV effect — the loop terminates at a report. F110-01 (narrowed) covers the missing decision binding.
