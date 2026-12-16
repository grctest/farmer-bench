# Stage 3 — Calibration

Question: is solar output anchored to a real climate rather than arbitrary constants?

## What works

- **source-verified** `src/farmbench/engine/calibrated-weather.ts#AMES_ANCHOR` declares
  `solarMjPerM2PerDay: 15.3` (Ames/ISU 1991–2020 normals), and
  `amesSolarAnchorGapMm(liveMeanSolarMj)` publishes the gap as
  `liveMeanSolarMj − AMES_ANCHOR.solarMjPerM2PerDay`.
- **source-verified** `dailyWeather` normalizes the clear-sky curve by
  `AMES_ANCHOR.solarMjPerM2PerDay / CLEAR_SKY_SOLAR_MEAN_MJ`, so the seasonal mean lands on
  the published anchor.
- **source-verified** `src/farmbench/engine/diversified-enterprises.ts#fallbackClearSkySolarMj`
  uses the same anchor, and `energySeasonSolarMjTotal` falls back to it per missing day, so a
  session without a climate seam prices the same irradiation basis.

## Gaps

- `AMES_ANCHOR` is a single annual mean; there is no monthly solar normal, so winter solar is
  shaped by the sine curve rather than the published monthly distribution.
- The anchor is used for normalization but the realized annual mean is not gated by any
  calibration band (the `weather-annual-precipitation-mm` band exists, not one for solar).

## Fix

- `src/farmbench/catalog/data/realism/` + `src/farmbench/validity/calibration.ts`: add a
  `weather-annual-solar-mj` band around 15.3 ±15% and observe it in the calibration report.
