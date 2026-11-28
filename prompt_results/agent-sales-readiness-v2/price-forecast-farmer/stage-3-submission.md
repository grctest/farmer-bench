# Stage 3 — Submission — price-forecast farmer

**Status: WORKS at the tool layer; engine/tool interval contract is split.**

## What works
- `submit_forecast` validates variable, target date, price subject and finite value via `createForecastSubmission`, validates `p10 <= p90`, persists up to `FORECAST_SUBMISSION_LIMIT` (500) submissions and echoes the stored submission including interval bounds (`tools/registry/info-economy.ts:1079-1175`). (**source-verified**)
- Price submissions require a crop subject with a market price profile; unsupported subjects get `VALIDATION_ERROR` with the allowed list (`:1050-1061`). (**source-verified**)
- The returned `calibration` is computed on the same tool call, so an agent can see score immediately. (**source-verified**)

## Broken / missing
- `createForecastSubmission` (`engine/marketing-plan.ts:299-367`) ignores interval bounds; the handler constructs them by object spread after the engine call. (**source-verified**)
- Replay verification uses fallback market bases (`createMarketState()` with no args at `marketing-plan.ts:67`), while live runs use catalog bases; a price forecast is verified against a slightly different market than the one traded. (**source-verified**)

## Fix
- Move interval validation into the engine constructor; thread catalog base prices/provenance into the calibration resolver (e.g. pass the live market state into `forecastCalibrationReport`).

## Evidence
- `tools/registry/info-economy.ts#submit_forecast` → `engine/marketing-plan.ts#createForecastSubmission`, `#forecastCalibrationReport`, `#marketClosesForDay`.
