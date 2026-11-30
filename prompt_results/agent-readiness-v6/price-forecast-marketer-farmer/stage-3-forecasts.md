# Stage 3 — Forecasts (price-forecast marketer farmer)

Stage verdict: **Partially functional.** Evidence: **source-verified**.

## Scope
`submit_forecast variable=price` and `get_forecast_calibration`: subject/date/value validation, bounded retention, deterministic close replay, MAE/RMSE/bias, whether accuracy changes anything beyond a descriptive score.

## Evidence matrix

| Gate | Evidence in current source | Class |
|---|---|---|
| Exposed | `submit_forecast`/calibration reads in `info-economy.ts` entries. | source-verified |
| Reachable | Valid subject/date/value required (`marketing-plan.ts:303`). | source-verified |
| Executed | `createForecastSubmission:303` appends bounded records; `forecastCalibrationReport:402` replays market closes. | source-verified |
| Effective | Scores have only read consumers (`info-value.ts:115`, `info-economy.ts:1159,1208`); `scoreFarmRun:968` reads no calibration field (PFM-02). | source-verified |
| Observable/recoverable | Preview reports MAE/RMSE/bias; seed fallback at `info-economy.ts:622,884,923,1158,1204` (PFM-04). | source-verified |
| Settled/durable | Forecast records persist with stable ids; `assertStateInvariants:115`. | source-verified |
| Repeatable/economical | Replay deterministic on same seed; no runtime probe. | source-verified (not runtime-probed) |

## Complete trace
- **Tool/action/schema:** `submit_forecast(variable=price, subject, targetDate, value)`, `get_forecast_calibration`.
- **Registration/availability:** `info-economy.ts` info entries; `TOOL_REGISTRY:579`.
- **Handler:** forecast handlers.
- **Engine mutation:** `marketing-plan.ts#createForecastSubmission:303`, `#forecastCalibrationReport:402`.
- **Scheduler/Night caller:** replay uses recorded market closes; no ledger/sale consumer.
- **Persisted state/invariants:** `info.forecastSubmissions`/`state.forecasts`; `assertStateInvariants:115`.
- **Observation/alert:** `observe.ts:2702` forecast projections at `:168,598,3006` (PFM-07 fixed).
- **Ledger/NAV:** none; `scoreFarmRun:968` does not read calibration.
- **Exact symbols:** `src/farmbench/engine/marketing-plan.ts:303,402`; `src/farmbench/tools/registry/info-economy.ts:622,884,923,1158,1204`; `src/farmbench/tools/registry/info-value.ts:115`; `src/farmbench/engine/scoring.ts:968`; `src/farmbench/runner/dispatcher.ts:1495`.

## Positive path
Submit an accurate forecast; assert replay MAE is low and observation exposes forecast count/spread.

## Negative / guard path
Submit an out-of-range value; assert validation rejection. Guard gap PFM-02: a worse MAE leaves sale price and NAV unchanged; PFM-04: preview without dispatcher seed uses `'farmbench'`.

## Findings raised in this stage
PFM-02 (Medium), PFM-04 (Low). PFM-07 (observation fields) fixed with current line numbers.

## Evidence caveat
Source-only at HEAD `b170effb`; runtime **not re-probed**. Persona params as in README.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Partially functional — PFM-02, PFM-04 remain open in current source. Current relevant symbols: `src/farmbench/engine/info-sensors.ts#publishedSensorNoiseMultiplier`, `src/farmbench/engine/info-sensors.ts#duplicateActiveSensor`, `src/farmbench/engine/info-subscriptions.ts#pruneExpiredSubscriptions`, `src/farmbench/engine/market-system.ts#depositFuturesMargin`. Historical stage analysis above is retained; no runtime probe was run.
