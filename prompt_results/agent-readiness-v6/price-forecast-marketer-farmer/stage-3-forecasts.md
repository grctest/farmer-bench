# Stage 3 — Forecasts

**Stage verdict: Partially functional.** Submission, validation, bounded retention, deterministic close-based scoring and MAE/RMSE/bias are all live. However, the score never reaches a decision or settlement seam, and an id derived from the capped array length wedges the tool after ~400 submissions. [source-verified]

## Evidence matrix

| Gate | Evidence | Source symbol | Evidence class |
|---|---|---|---|
| Exposed | `submit_forecast` (order 84, `'*'`, domain `observe`), `get_forecast_calibration` (84.5, `'*'`) — one entry each. | `registry/info-economy.ts#1191–1196,1364–1367` | source-verified |
| Schema | Generated closed schemas include `variable`, `value`/`forecastValue`, `targetDay`/`target_day`, `targetYearIndex`/`target_year`, `horizonDays`, `subjectId`, `p10`, `p90`, `includeErrors`. | `input-schema-fallbacks.json#submit_forecast` / `#get_forecast_calibration` | source-verified |
| Reachable | Phase `'*'`, no prerequisites; price forecasts require a crop with a positive quote in the current market (`isPriceForecastSubject`), otherwise `VALIDATION_ERROR` with `allowed` list. | `info-economy.ts#1220–1234`; `engine/marketing-plan.ts#94–102` | source-verified |
| Executed | `createForecastSubmission` validates date/horizon/value, rejects past targets, validates interval bounds; handler writes both `info.forecastSubmissions` and `state.forecasts` with `.slice(-400)`; `get_forecast_calibration` calls `forecastCalibrationReport`. | `engine/marketing-plan.ts#332–422`; `info-economy.ts#1290–1357,1370–1404` | source-verified |
| Effective | Calibration scores only target days whose recorded close exists; `realizedMarketPriceCents` reads `state.market.closeHistory`; `allowReplayFallback` defaults false and all public callers pass false. Metrics: MAE, RMSE, bias, Brier, interval coverage, mixed-unit flag. | `engine/marketing-plan.ts#106–124,466–520,628–…`; `info-economy.ts#1315–1355` | source-verified |
| Observable | `get_forecast_calibration`, `get_value_of_information.forecastCalibration`, and `get_observation` forecast projection (`forecastSubjects`, `forecastCount`, `forecastSpreadPct`) expose the score. | `engine/observe.ts#225,690,2986–2988,4264–4272`; `info-value.ts#151–172` | source-verified |
| Settled/durable | Both arrays bounded at 400, matching `assertForecasts`; dispatcher validates invariants after each mutation and rejects with `INVARIANT_VIOLATION` if violated. | `engine/state/invariants-sensing-marketing-water.ts#311–320`; `runner/dispatcher.ts#1618–1639` | source-verified |
| Repeatable/economical | Replay helper `marketClosesForDay` exists but is not called by any public tool; every public resolver uses recorded closes only. ID collision at cap wedges repeat submission (PFM-09). | `engine/marketing-plan.ts#58–81,126–152`; `info-economy.ts#1292` | source-verified |

## Complete trace

| Public tool / action | `submit_forecast variable=price subjectId=corn targetDay=… value=…`; `get_forecast_calibration`. |
|---|---|
| Exact schema | As in matrix; `variable` accepts `tMaxC`, `tMinC`, `precipMm`, `rainProbability`, `price` (`info-economy.ts#240–244`). |
| Registration & availability | Phase `'*'`, domain `observe`, provider-visible, no capacity/cash gate. |
| Handler | `info-economy.ts#1197–1358`, `#1370–1404`. |
| Engine mutation | `info.forecastSubmissions`, `state.forecasts`; both capped at `FORECAST_SUBMISSION_LIMIT = 400`. |
| Scheduler/Night caller | `recordMarketClose` appends the day's authoritative close during `stepMarketPrices` (evening) and again after `advanceMarketRhythmNight`; `forecastCalibrationReport` consumes those recorded closes. |
| Persisted state & invariants | `assertForecasts` checks bounded array, unique ids, valid topic/subject/year/day, `resolvedYearIndex`/`realizedValue` fields. |
| Observation/alert | Forecast projection in `buildObservation`; calibration read tools. |
| Ledger/NAV settlement | None — calibration is descriptive; no ledger posting and no scoring input. |
| Evidence class | source-verified (static). Runtime not re-probed. |

## Findings in this stage

- **PFM-09 (High)** — id derived from capped array length collides at retention limit; second same-day submission is rejected as `INVARIANT_VIOLATION` and the call then three-strike locks. See `findings-and-fixes.md`.
- **PFM-10 (High)** — calibration never feeds a decision or settlement seam. Same file.
- **PFM-16 (Low)** — deterministic replay fallback has no live public caller and replays from default market state, not the run's catalog/report-adjusted path. Same file.
- **PFM-15 (Low)** — `lat.md/marketing-channels.md#59` still says 500; source constant is 400. Same file.

## Explicitly verified non-findings

- Past target dates, non-positive price values, out-of-range weather values, and unordered/partial intervals are rejected (`marketing-plan.ts#346–408`). [source-verified]
- Price subjects require a positive quote in the active run market (`info-economy.ts#1222–1233`). [source-verified]
- Both public arrays use the same 400 bound as the invariant; the original PFM-01 500-vs-400 mismatch is gone. [source-verified]
