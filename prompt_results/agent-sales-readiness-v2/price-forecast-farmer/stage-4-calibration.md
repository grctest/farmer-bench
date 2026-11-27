# Stage 4 — Calibration

SPLIT: point accuracy is real; interval coverage is invalid for price..

## What works

- `forecastCalibrationReport` routes price submissions through a cached resolver that replays `stepMarketPrices` evening closes, and weather submissions through `dailyWeather` (`marketing-plan.ts:398-450,51-119`).
- The submit handler threads `context.seed` into calibration (`info-economy.ts:1144-1145`); seed mismatch is not present.

## What is broken or missing for an AI agent

- `forecastIntervalCoverage` resolves `actual` exclusively from `dailyWeather` for every variable (`weather.ts:1447-1491`), so a price band is scored against temperature/precipitation. `submit_forecast`/`get_forecast_calibration` filter price submissions out before calling it, but `get_value_of_information` passes all of them (`info-value.ts:108-119`).

## How to fix

- Add a resolver parameter to `forecastIntervalCoverage`, use the seeded close for price subjects everywhere, and add an interval-coverage band to calibration evidence.

## Evidence

- Source-verified: `marketing-plan.ts:398-450,51-119`; `weather.ts:1447-1491`; `info-economy.ts:1144-1145,1151-1173,1200-1213`; `info-value.ts:108-119`.
- Runtime-probed: verified price submission (forecast 480, resolver close 460) → MAE/RMSE/bias 20; the same submission with p10=400/p90=600 in `forecastIntervalCoverage` → `{verifiedIntervals:1, insideCount:0, coverage:0}` against weather truth.

Lens: Documented price forecasts with intervals and forecast-driven selling versus weather-only forecast variables.

Persona: Seed-1 agent submitting price forecasts with intervals, reading calibration and selling early or late on the forecast.
