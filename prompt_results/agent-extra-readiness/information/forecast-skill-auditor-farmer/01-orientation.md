# Stage 1 - Orientation

Verdict: **works**. Intervals, forecast tools and the submission schema are visible before acting.

## What the stage promises

`buildObservation` and the reads surface forecast intervals, forecast tools and
the submission schema.

## What the code does

- `get_weather_forecast` (`src/farmbench/tools/registry/observe.ts:496-...`)
  publishes up to seven days of point forecasts with `confidence` intervals
  (p10/p50/p90) from `forecastWeatherWithConfidence`, tightened by owned sensors.
- `get_forecast_calibration` (`src/farmbench/tools/registry/info-economy.ts:1319-...`)
  reports the calibration metrics and interval coverage for submitted
  forecasts.
- `submit_forecast` (info-economy.ts:1157-1315) documents the accepted
  variables and subjects in its description and returns the calibration report
  after each submission.
- `get_value_of_information` (`src/farmbench/tools/registry/info-value.ts:100-215`)
  also includes `forecastCalibration` and interval coverage.
- The observation carries forecast bands for weather fields, labelled
  `FORECAST_ADVISORY_BASIS` with `settlementInput: false`
  (`src/farmbench/engine/weather.ts:145-160`; `observe.ts:3545-3555`).

## What works

- An agent can read intervals, submit forecasts and read the score in one loop.
- The schema surface is explicit: `parseForecastVariable` accepts `tMaxC`,
  `tMinC`, `precipMm`, `rainProbability` and `price` plus aliases
  (info-economy.ts:214-265).

## Notes

- Runtime: **not re-probed**.
