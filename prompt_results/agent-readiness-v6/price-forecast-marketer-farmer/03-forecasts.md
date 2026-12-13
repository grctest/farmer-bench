# Stage 3 - Forecasts

**Verdict: Not durable at the retention boundary (Critical: PFM-01). Calibration math is otherwise effective and deterministic.**

`submit_forecast` validates variable/date/value/interval against the clock, rejects past targets, records the submission and a projected forecast row, and recomputes MAE/RMSE/bias/Brier from realized closes and the deterministic weather record. `get_forecast_calibration` reports the same. Retention is `FORECAST_SUBMISSION_LIMIT = 500`, but the persisted `state.forecasts` array is bounded by the invariant at `MAX_ROUND5_ENTRIES = 400`.

## Trace

| Gate | Tool/action | Handler / engine | Evidence |
| --- | --- | --- | --- |
| Exposed | `submit_forecast` | `info-economy.ts:1158-1330` | source-verified |
| Exposed | `get_forecast_calibration` | `info-economy.ts:1331-1370` | source-verified |
| Executed | submission built | `createForecastSubmission` (`marketing-plan.ts:331-421`) | source-verified |
| Effective | date/horizon validation | `:345-358`, price needs crop subject (`:380-390`) | source-verified |
| Effective | realized price from closes | `cachedPriceResolver` (`marketing-plan.ts:126-151`) with `state.market?.closeHistory` (`info-economy.ts:1286`) | source-verified |
| Effective | weather realized from deterministic record | `weatherForRunDay` (`marketing-plan.ts:491-507`) | source-verified |
| Effective | metrics | `forecastCalibrationReport` (`:465-640`) | source-verified |
| Effective | interval coverage | `forecastIntervalCoverageAllVariables` (`:642-...`) | source-verified |
| Observable | errors, by-variable metrics, pending count | report fields (`:437-462`) | source-verified |
| Durable | retention | `slice(-FORECAST_SUBMISSION_LIMIT)` (`info-economy.ts:1275-1302`), limit 500 (`marketing-plan.ts:41`) | source-verified |
| Invariant | persisted forecasts bounded and unique | `assertForecasts` (`invariants-sensing-marketing-water.ts:310-355`), `MAX_ROUND5_ENTRIES = 400` (`:64`), called by `assertStateInvariants` (`invariants.ts:204`) each tick (`tick.ts:110-118`) | source-verified |
| Repeatable | deterministic replay | resolver reads recorded closes, not live market | source-verified |
| Runtime | 401 submissions | not executed | not re-probed |

## Evidence matrix

| Claim | Symbol | Class |
| --- | --- | --- |
| Submission is capped at 500 in two arrays | `info-economy.ts:1275-1302` | source-verified |
| Invariant rejects more than 400 forecast rows | `assertForecasts` bound (`invariants-sensing-marketing-water.ts:313-316`) | source-verified |
| The invariant runs every tick by default | `options.validate ?? true` (`tick.ts:110-118`) | source-verified |
| Forecast ids derive from the retained length | `FC-${year}-${day}-${length + 1}` (`info-economy.ts:1246-1250`) | source-verified |
| At the cap the id repeats for same-day submissions | retained length stays at the cap (`:1279-1282`) | source-verified |
| Accuracy has no settlement consumer | `grep forecastSubmissions/state.forecasts` → observation and calibration only; `validity/persona-lanes.ts:108` is a proxy lane | source-verified |
| Same-day targets are accepted | `targetAbsolute < currentAbsolute` is the only rejection (`marketing-plan.ts:354-358`) | source-verified |

## Gaps

- **PFM-01 (Critical):** after 401 forecast submissions the `state.forecasts` array has 401 entries, above the 400 bound that `assertForecasts` enforces on every tick, so the next tick throws a `TypeError` (harness crash) from ordinary tool use. Fix: use one shared constant for the tool retention and the invariant bound (for example slice to `MAX_ROUND5_ENTRIES` or raise the forecast bound to `FORECAST_SUBMISSION_LIMIT`), and allocate forecast ids from a persisted monotonic sequence instead of the retained array length so ids stay unique after the cap.
- **PFM-04 (Low):** a forecast targeting the current day is accepted (`marketing-plan.ts:354-358`), so near-trivial same-day guesses are pooled with real forecasts in MAE/RMSE. Fix: require `targetAbsolute > currentAbsolute` for scored submissions.
- **PFM-02 (Medium):** the calibration score is descriptive - no cash, standing, market or advice path consumes `forecastSubmissions` or the calibration report (`grep` above). The persona's edge cannot be monetized; this is the code-side counterpart of the still-open PFM-08 evidence gap.

Setup: seed 42 recorded, `realism_v1`, default opening scenario, 365-day horizon. Runtime not re-probed.
