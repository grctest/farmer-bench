# Stage 2 — Radiation signal

Question: does sunlight vary by day and is the forecast usable?

## What works

- **source-verified** `src/farmbench/engine/weather.ts#dailyWeather` computes
  `solarMj = max(2, round(clearSkySolarMj(day) × cloudFactor / CLOUD_FACTOR_MEAN × 10) / 10)` with
  `cloudFactor = 1 − 0.45·min(1, precip/12) − 0.15·uniform(seed,'weather',day,'solar-cloud',0)`
  (lines 459–468). Radiation varies by seeded precipitation and cloud noise and is clamped at 2 MJ/m².
- **source-verified** `clearSkySolarMj` is a half-sine `8 + 12·sin(day/365·π)` rescaled by
  `AMES_ANCHOR.solarMjPerM2PerDay / (8 + 24/π)`, so the annual mean lands on 15.3 MJ/m²/day
  (lines 398–416).
- **source-verified** `DailyWeather.solarMj` is part of the typed record, and
  `forecastWeatherWithConfidence` publishes a `solarMj` interval beside point forecasts
  (`weather.ts:691-731`), with point error `tNoise × 0.3` (`weather.ts:676`) and horizon-degrading
  `forecastErrorScale` (line 1746).
- **source-verified** `regimeWeatherForDay` / `weatherForRunDay` apply the regime solar multiplier to
  the reading used by settlement (`weather.ts:2052-2122`, `REGIME_SOLAR_WIND` 2170–2182;
  `diversification.ts:60-74`).
- **source-verified** realized solar now also scales crop thermal time: `quarterlyCropGdd` passes
  `{seed, solarMj: weather.solarMj}` for long-day stands (`agronomy.ts:1376-1392`) and
  `phenology.ts#solarGddModifier` bounds the factor to ±sensitivity (lines 1186–1209). This confirms the
  remediation claim; it is a crop effect, not an energy one.

## Gaps

- The forecast's solar point error and band are both derived from the **temperature** error
  (`tNoise × 0.3`, `temperatureSd × 0.3`). At horizon 1 that is ±0.26 MJ against a daily solar range of
  roughly 2–20 MJ, so the solar band is drastically overconfident (F6).
- Forecast truth ignores the persisted climate regime: `forecastWeather` drops
  `ForecastFieldOptions.climate` when no `fieldId` is given (`weather.ts:635-656`), and both
  `get_weather_forecast` and the observation's `forecastOutlook` call it without one. In a drought or
  wet year the solar forecast is biased (N4).
- Solar intervals are published but never scored: `submit_forecast` accepts only
  tMaxC/tMinC/precipMm/rainProbability/price (`info-state.ts:128-134`), and
  `forecastIntervalCoverageAllVariables` has no solar truth resolver
  (`marketing-plan.ts:653-660`). `forecastIntervalCoverage` silently skips variables without one
  (`weather.ts:1863-1870`).
- `solarMj` is a daily aggregate only; there is no hourly shape, so a panel cannot price peak hours
  against flat export even though `ENERGY_GRID_EXPORT_SHARE` splits the meter.
- The solar `p10/p90` band is not in the per-field `weatherOutlook` (only temperature/precip/humidity,
  `observe-views.ts:3802-3819`), though it is in the three-day `forecastOutlook`.

## Fix

- `weather.ts#forecastWeather` / `#forecastWeatherWithConfidence`: give solar its own error scale
  instead of reusing `tNoise`/`temperatureSd`.
- Resolve forecast truth through `weatherForStateRead({seed, climate, yearIndex, day})` (or pass
  `fieldId`) so the regime applies.
- Add `solarMj` to `ForecastVariable`, the `submit_forecast` parser and the coverage resolvers, so
  interval coverage can be scored per variable (`forecastIntervalCoverage` already exists).
