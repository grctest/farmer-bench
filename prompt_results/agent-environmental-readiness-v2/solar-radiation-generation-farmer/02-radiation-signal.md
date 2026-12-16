# Stage 2 — Radiation signal

Question: does sunlight vary by day and is the forecast usable?

## What works

- **source-verified** `src/farmbench/engine/weather.ts#dailyWeather` computes
  `solarMj = max(2, round(clearSkySolarMj(day) × cloudFactor / CLOUD_FACTOR_MEAN))`, where
  `cloudFactor = 1 − 0.45·min(1, precip/12) − 0.15·uniform(seed,'weather',day,'solar-cloud',0)`.
  Radiation therefore varies by seeded precipitation and cloud noise, and is clamped at
  2 MJ/m².
- **source-verified** `DailyWeather.solarMj` is part of the typed record, and
  `forecastWeatherWithConfidence` publishes a `solarMj` interval beside point forecasts
  (`forecastInterval(point.solarMj, temperatureSd × 0.3, 1, 'solarMj')`), with point error
  `tNoise × 0.3` in `forecastWeather`. Forecast skill degrades with horizon via
  `forecastErrorScale`.
- **source-verified** `regimeWeatherForDay` / `weatherForRunDay` apply regime multipliers to
  the solar reading used by settlement.

## Gaps

- The forecast band for solar is tied to the *temperature* standard deviation, not a
  measured solar skill; there is no dedicated solar-error calibration.
- `solarMj` is a daily aggregate only; there is no hourly shape, so a panel cannot price
  peak-hours vs. flat export even though `ENERGY_GRID_EXPORT_SHARE` splits the meter.

## Fix

- `src/farmbench/engine/weather.ts#forecastWeatherWithConfidence`: derive the solar band
  from its own error scale and record it in forecast evidence, so interval coverage can be
  scored per variable (`forecastIntervalCoverage` already exists).
