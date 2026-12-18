# Stage 3 — Calibration

Question: is solar output anchored to a real climate rather than arbitrary constants?

## What works

- **source-verified** `src/farmbench/engine/calibrated-weather.ts#AMES_ANCHOR` declares
  `solarMjPerM2PerDay: 15.3` (Ames/ISU 1991–2020 normals, lines 19–30), and
  `amesSolarAnchorGapMm(liveMeanSolarMj)` publishes the gap as
  `liveMeanSolarMj − AMES_ANCHOR.solarMjPerM2PerDay` (lines 45–50).
- **source-verified** `dailyWeather` normalizes the clear-sky curve by
  `AMES_ANCHOR.solarMjPerM2PerDay / CLEAR_SKY_SOLAR_MEAN_MJ` (`weather.ts:409-416`), so the seasonal mean
  lands on the published anchor; a committed unit test asserts the realized annual mean is within 10%
  of 15.3 (`tests/unit/engine/weather-calibrated-live.test.ts:61-70`). [committed-artifact]
- **source-verified** `src/farmbench/engine/diversified-enterprises.ts#fallbackClearSkySolarMj`
  (lines 857–863) uses the same anchor, and `energySeasonSolarMjTotal` falls back to it per missing day
  (lines 870–883), so a session without a climate seam prices the same irradiation basis.
- **source-verified** the regime companions (`REGIME_SOLAR_WIND`, `weather.ts:2170-2182`) are applied
  exactly once on the live path (`resolveWeatherForDay`, lines 2052–2122).

## Gaps

- `AMES_ANCHOR` is a single annual mean. There is no monthly solar normal, so the seasonal shape is a
  sine rather than the published monthly distribution.
- The realized annual mean is not gated by a calibration band: `CALIBRATION_BANDS`
  (`src/farmbench/validity/calibration.ts:396-…`) has `weather-annual-precipitation` and
  `weather-july-maximum-temperature` but no solar band. The ±10% check exists only as a unit test.
- `CLOUD_FACTOR_MEAN = 0.86` (`weather.ts:401`) is the hand-set expected attenuation folded into the
  anchor-normalized path; it is not registered as provisional and would silently shift the annual mean
  if the precipitation calibration changed.
- The published `solarAnchorGapMj` compares **today's** radiation to the annual mean
  (`observe-views.ts:2310`), so it is negative every winter and positive every summer regardless of
  calibration. The season-mean helper `amesSolarAnchorGapForRun` (`weather.ts:2185-2191`) is dead, and
  `amesSolarAnchorGapMm` is named in millimetres while returning MJ/m² (N8).
- The energy constants that turn radiation into money (`ENERGY_ECONOMICS`, `ENERGY_METER_PROFILES`,
  floor/export shares, power tariffs) are unregistered provisional numbers (F5).

## Fix

- `src/farmbench/catalog/data/realism/` + `src/farmbench/validity/calibration.ts`: add a
  `weather-annual-solar-mj` band around 15.3 ±15% and a monthly-shape band, and observe them in the
  calibration report.
- Register `CLOUD_FACTOR_MEAN` and the energy constants in `PROVISIONAL_REGISTER`.
- Publish the season-mean anchor gap (rename to `amesSolarAnchorGapMj`) and add `solarSeasonToDateMj`
  beside the precipitation season-to-date field.
