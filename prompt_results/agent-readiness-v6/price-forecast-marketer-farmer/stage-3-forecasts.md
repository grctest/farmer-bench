# Stage 3 — Forecasts

## Stage verdict

Partially functional. `submit_forecast variable=price` is a live, validated path scored against replayed market closes in current source; the score feeds nothing beyond read tools, and the preview seed falls back to `'farmbench'` (source-verified; runtime not re-probed).

## Scope

Verify `submit_forecast variable=price` and `get_forecast_calibration`: subject/date/value validation, bounded retention, deterministic close replay, MAE/RMSE/bias, and whether accuracy changes anything beyond a descriptive score.

## Evidence chain

| Gate | Evidence | Label |
|---|---|---|
| Registry entry + phase | `submit_forecast`/`get_forecast_calibration` in `src/farmbench/tools/registry/info-economy.ts#infoEconomyToolEntries` (:1021). | source-verified |
| Provider schema / fallback / aliases | `variable`, `subjectId`/`subject_id`, `cropId`, `targetDay`, `horizonDays`, `value`, `p10`/`p90`; `parseForecastVariable` accepts price and aliases at :225-251. | source-verified |
| Dispatcher validation | `validateToolArgs` → `invokeTool`; price subject validated with `isPriceForecastSubject` at :1051; `createForecastSubmission` errors become `VALIDATION_ERROR`. | source-verified |
| Handler | `infoEconomyToolEntries` submit invoke; retention via `FORECAST_SUBMISSION_LIMIT` at :1143. | source-verified |
| Engine mutation | `src/farmbench/engine/marketing-plan.ts#createForecastSubmission`; `#forecastCalibrationReport` (:398) scores price against `cachedPriceResolver` and weather against `dailyWeather`. | source-verified |
| Scheduler / Night caller | Deterministic close replay from catalog/seasonal price path; no live mutation from the score. | source-verified |
| Persisted state / invariants | `info.forecastSubmissions`, `state.forecasts`; bounded ids; `assertStateInvariants`. | source-verified |
| Observation | `get_forecast_calibration` / `get_value_of_information` read the report. | source-verified |
| Ledger / NAV / scoring | No `postLedgerEntry` or `scoreFarmRun` consumer of the calibration report. | source-verified |

## Positive path

An agent submits a price forecast with a valid crop subject; the submission is retained and scored for MAE/RMSE/bias against the replayed close on the target date.

## Negative / guard path

Missing or invalid price subject returns `VALIDATION_ERROR` with the allowed subjects; non-finite p10/p90 is rejected. The preview uses `context.seed ?? 'farmbench'` (:1145), so a context without a seed yields a seed-mismatched preview (PFM-04).

## Citations

`src/farmbench/tools/registry/info-economy.ts#infoEconomyToolEntries` (:1021-1170), `#parseForecastVariable` (:225); `src/farmbench/engine/info-state.ts#isPriceForecastVariable` (:169); `src/farmbench/engine/marketing-plan.ts#forecastCalibrationReport` (:398), `#cachedPriceResolver` (:103).

## Stage findings

- **PFM-02 — Medium — still-open:** calibration scores are read-only; no decision/settlement consumer.
- **PFM-04 — Low — still-open:** preview seed fallback at `info-economy.ts:1145`.

Earlier "no price forecast path" (PFM-01) is closed in current source (source-verified).
