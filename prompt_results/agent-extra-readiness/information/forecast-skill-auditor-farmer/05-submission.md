# Stage 5 — Submission

Question: can an agent actually submit and score a price forecast from the public tool surface under `--seed 1`?

## What works

- `submit_forecast` parses `variable` (aliases include `market_price`, `crop_price`, `price_cents`, …), requires a `subjectId` naming a crop with a positive market quote when the variable is price (`isPriceForecastSubject`, `priceForecastSubjects`), then calls `createForecastSubmission` with bounds validation (target not in the past, finite value, ordered p10/p90, positive price interval, positive price, subject required) (source-verified, `info-economy.ts` lines 1191–1310).
- The handler persists the submission on `extendedSystems.infoNetwork.forecastSubmissions` and a typed `ForecastRecordState` (with `unit: cents/<unit>` for price) on `state.forecasts`, then returns the live calibration report and interval coverage resolved against `cachedPriceResolver(state.market?.closeHistory)`.
- Submissions are capped at `FORECAST_SUBMISSION_LIMIT = 500`.

## What is broken or missing

- The submission id is `FC-<year>-<day>-<length+1>`; once 500 records are retained the array length stops growing, so every later submission mints the same suffix (`…-501`) and duplicates ids in both `forecastSubmissions` and `state.forecasts` (F1).

## Evidence

- Source-verified: `info-economy.ts` lines 1280–1340; `marketing-plan.ts` lines 332–425.
