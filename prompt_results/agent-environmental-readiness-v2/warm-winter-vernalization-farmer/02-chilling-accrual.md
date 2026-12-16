# Stage 2 — Chilling accrual

Question: does `chillingHoursSincePlanting` accrue only in the documented cold band, so a warm winter leaves the stand short even when calendar GDD looks normal?

## What works

- **source-verified** `chillingHoursSincePlanting(plantingDay, currentDay, soilTempC, plantingYearIndex, currentYearIndex)` computes elapsed days (year-aware, not modulo-reduced across a boundary) and applies `hourlyRate = soilTempC < CHILLING_SOIL_TEMP_C ? 1 : WARM_NIGHT_CHILL_SHARE`, returning `elapsedDays × 24 × hourlyRate`.
- **source-verified** warm nights therefore accrue only a partial share, so a warm winter accumulates far less chilling than a cold one at the same calendar GDD.
- **source-verified** the function rejects out-of-range days, negative year indices and non-finite temperatures, so a caller cannot feed a fake cold value.

## Gaps

- The rate is a two-step function of the *current* soil temperature applied to every elapsed day: it does not integrate each day's own temperature. A single cold day seen now credits the whole interval at the cold rate; a single warm day debits it. This is coarse and path-dependent on when the read happens.
- `WARM_NIGHT_CHILL_SHARE` is a provisional constant; there is no calibration band for chilling.

## Fix

- Accrue per day in the tick (store `vernalizationHours` incrementally from that day's soil temperature) instead of recomputing the whole interval from today's temperature.
