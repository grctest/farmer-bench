# Stage 3 — Forecasts (price-forecast marketer farmer)

**Stage verdict: Partially functional.** Forecast submission, bounded retention and deterministic calibration replay are live. MAE/RMSE/bias are produced but have no decision or settlement consumer.

**Recorded context (not probed):** seed example `1`, ruleset `standard`, horizon 365 days.

## Evidence matrix

| Public tool/action | Exact schema / aliases | Registration & availability | Handler → engine mutation | Night / settlement | Observation / recovery | Evidence class & source |
|---|---|---|---|---|---|---|
| `submit_forecast` variable=price | `variable`, subject/date/value; price topic | `infoEconomyToolEntries`, `src/farmbench/tools/registry/info-economy.ts:1021` | `createForecastSubmission` (`src/farmbench/engine/marketing-plan.ts:299`) validates and appends to `info.forecastSubmissions` sliced to `FORECAST_SUBMISSION_LIMIT`; also mirrors into `state.forecasts` | calibration replays against same catalog/seasonal price path via `forecastCalibrationReport` (:398) | `get_forecast_calibration` at :1183; seed fallback at :1145 | source-verified |
| `get_forecast_calibration` | read | `infoEconomyToolEntries`, :1183 | `forecastCalibrationReport` computes error metrics over retained submissions | no settlement consumer | `enablingTool` in observation | source-verified |

## Complete trace

`submit_forecast` is a single registered entry. The handler wraps `createForecastSubmission` in a try/catch that returns `VALIDATION_ERROR` for agent input; successful submissions append to the bounded forecast list and to `state.forecasts`. The preview immediately after submission calls `forecastCalibrationReport` with `context.seed` (`:1144-1146`). Replay uses the recorded market-close path, so an intentionally wrong forecast produces worse calibration — but that score is never compared to a threshold that changes a sale, a price or a ledger posting. Consumers of `forecastCalibrationReport` are limited to `src/farmbench/tools/registry/info-value.ts:109` and `src/farmbench/tools/registry/info-economy.ts:1146,1195`; consumers of `evaluateMarketingPlan` are `info-economy.ts:161,987,1009`. `scoreFarmRun` (`src/farmbench/engine/scoring.ts:968`) does not read the calibration report.

PFM-04 source detail: the fallback `typeof context?.seed === 'string' ? context.seed : 'farmbench'` would score a preview against a different seeded path, but `invokeToolCore` always passes `seed: session.run.seed` (`src/farmbench/runner/dispatcher.ts:1422`), so the fallback cannot occur in a dispatcher-driven run. It remains a Low direct-caller drift only.

## Findings raised in this stage

- **PFM-02 (Medium):** forecast accuracy is descriptive-only; no consumer turns MAE/RMSE/bias into a timed-sale decision or price realization.
- **PFM-04 (Low):** seed fallback `'farmbench'` in preview calibration, unreachable from the normal dispatcher path.
