# Stage 2 — Chilling accrual

Question: does `chillingHoursSincePlanting` accrue only in the documented cold band, so a warm
winter leaves the stand short even when calendar GDD looks normal?

Docs: `lat.md/crops.md#Crop development`, `lat.md/weather.md#Daily weather`,
`lat.md/spatial-realism.md#Field zones`.
Sources: `src/farmbench/engine/chill-photoperiod.ts`,
`src/farmbench/engine/agronomy.ts#chillingHoursSincePlanting`, `#createAgronomySystem`,
`src/farmbench/engine/phenology.ts#advanceCropStandTick`,
`src/farmbench/engine/crop-zones.ts#advanceAllZones`.

## What works

- **source-verified** the live counter is persisted and credited once per Night from that Night's
  soil temperature: `advanceCropStandTick` adds `vernalizationHoursDelta` only on `phase === 'night'`
  to `stand.vernalizationHours` (`phenology.ts` lines 708-709, 725-728, 748-754). The agronomy
  system supplies `nightChillHoursForSoilTemp(updated.soil.temperatureC)` for
  `vernalizationIncluded` stands (`agronomy.ts` lines 2001-2010), and zoned stands use the same
  helper (`crop-zones.ts` lines 793-799, 851-871). Chill is irreversible: nothing subtracts hours.
- **source-verified** the band is a single authority: `CHILLING_SOIL_TEMP_C = 7` earns 24 h, a
  warmer Night earns `WARM_NIGHT_CHILL_SHARE = 0.15` × 24 = 3.6 h
  (`chill-photoperiod.ts` lines 8-11, 20-22).
- **source-verified** `chillingHoursSincePlanting` is year-aware (whole years rather than modulo
  elapsed days), validates days/year indices/temperature, and is now only the fallback for stands
  without a persisted counter (`agronomy.ts` lines 1115-1155, 1200-1213). The previous F2
  read-timing bug is therefore resolved on the live path.
- **source-verified** soil temperature is a smoothed air-temperature state
  (`soil.ts#updateSoilWithFlux`, `temperatureC += (airTempC - temperatureC) * 0.3`), so the band is
  weather-derived rather than a caller value.

## Gaps

- **source-verified (High, V1)** the warm-night share is a flat floor with no upper-temperature
  cutoff, so every Night credits at least 3.6 h. 600 h / 3.6 h = 167 Nights. From the latest
  in-window planting (Oct 5, run day 219) that lands on next-year March 21 in the warmest possible
  winter, months before winter wheat can flower. The "warm winter leaves the stand short" outcome
  is therefore unreachable for an in-window planting, and the constants are uncalibrated and
  unregistered (`catalog/provisional.ts` has no chilling entry).
- **source-verified** one Night's soil temperature prices 24 h of chilling; there is no hourly
  integration and no daily mean, so a single warm Night reading is the whole day's credit.
- **source-verified** the fallback `chillingHoursSincePlanting` still applies today's soil
  temperature to every elapsed day, so a legacy stand without the counter remains path-dependent
  on read timing (Low residual of F2).
- **source-verified** `get_field_status` shows 0 h for a stand without the counter even though the
  development path would use the elapsed-day proxy (`observability.ts` lines 1039-1065).

## Fix

- Band the warm-night credit by temperature (full below 7 °C, tapering to zero around 10-14 °C),
  accrue from an hourly/daily series, recalibrate `VERNALIZATION_REQUIRED_CHILLING_HOURS`, and
  register the band in `PROVISIONAL_REGISTER`.
- Backfill `vernalizationHours` on restore/planting for legacy stands, or make the status read use
  the same `chillingHoursSincePlanting` fallback as the development path.
- Add a unit test asserting a heat-regime winter leaves a September-planted stand short at a
  plausible heading date, and a paired warm/cold counterfactual lens (F3).
