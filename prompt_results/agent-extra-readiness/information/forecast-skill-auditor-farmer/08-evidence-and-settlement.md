# Stage 8 — Evidence and settlement

Does a fixed-seed 365-day year show forecast skill actually scored, or is the mechanic cosmetic?

## What works

- Scoring is live and deterministic given a seed and submissions: `forecastCalibrationReport` uses `dailyWeather(seed, targetDay)` and a cached price resolver (`src/farmbench/engine/marketing-plan.ts:398-421`), and `ForecastSubmission` target dates are validated against the clock (`createForecastSubmission:320-324`). **[source-verified]**
- `get_forecast_calibration` is phase `'*'` and available throughout the year (`src/farmbench/tools/registry/info-economy.ts:1183-1218`), so an agent can verify score accumulation at settlement. **[source-verified]**

## What is broken / missing

- A fixed `--seed 1` provider-free run never calls `submit_forecast` (default noop driver; `scripted_farm_year` drives crop/layer tools only — `README.md:5`). With no model provider authorized, no 365-day year in this environment produces submissions to score. **[source-verified]**
- The native schema defect (05-submission.md) means even a provider run following the documented entrance would fail before persisting a forecast. **[source-verified]**
- No runtime probe was run (`bun` unavailable); no observed `--seed 1` result is claimed. **[environment-verified]**

## Fix

Add a provider-free scripted `--seed 1` driver that submits weather and price forecasts on known days and asserts `verified > 0` plus a price error record in `get_forecast_calibration` at year end.
