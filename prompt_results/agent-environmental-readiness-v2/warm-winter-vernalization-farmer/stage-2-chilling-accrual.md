# Stage 2 - Chilling accrual

Does `chillingHoursSincePlanting` accrue only in the documented cold band, so a warm winter
leaves the stand short even when calendar GDD looks normal?

## Public surface

- `src/farmbench/engine/agronomy.ts#chillingHoursSincePlanting` (re-export of the
  chill-photoperiod authority) and `#WINTER_WHEAT_CHILLING_HOURS`.
- `src/farmbench/engine/chill-photoperiod.ts#CHILLING_SOIL_TEMP_C`,
  `#WARM_NIGHT_CHILL_SHARE`, `#nightChillHoursForSoilTemp`.
- Night credit: `agronomy.ts` -> `advanceFieldCrop` (`vernalizationHoursDelta`), and the zoned
  path `crop-zones.ts#advanceAllZones`.
- Persisted counter: `phenology.ts#CropStand.vernalizationHours`.

## What the design docs promise

`lat.md/crops.md#Crop development`: GDD accrues only while the seedbed is trafficable and the
thermal gate is open; chilling is tracked for winter crops. `lat.md/weather.md#Daily weather`:
seeded weather produces temperature.

## Source trace

- `nightChillHoursForSoilTemp(soilTempC) = 24 × (soilTempC < 7 ? 1 : 0.15)`, credited once per
  Night tick from the field's live soil temperature (`agronomy.ts`, only when the stand is
  vernalization-included and the phase is Night).
- `advanceCropStandTick` adds the delta only on the Night phase and only when the stand has a
  persisted `vernalizationHours` counter.
- `chillingHoursSincePlanting(plantingDay, currentDay, soilTempC, plantingYear, currentYear)`
  computes `elapsedDays × 24 × (soilTempC < 7 ? 1 : 0.15)` - a retrospective estimate that
  applies the *current* soil temperature to every elapsed day.
- `quarterlyCropGdd` prefers `stand.vernalizationHours` and falls back to that estimate; the
  zoned path uses `vernalizationProgress(stand.vernalizationHours ?? 0, ...)` with no fallback
  and derives soil temperature from the air-temperature midpoint when absent.

## What works

- Accrual is weather-derived (live soil temperature), crop-specific (only vernalizing stands),
  and irreversible: warm spring nights cannot remove chilling already banked.
- A warm winter really does leave the stand short: below the 7 C band a night earns 3.6 h
  instead of 24 h, so from a ~day-250 planting to day 365 about 115 nights accrue ~414 h
  (< 600) in a warm winter versus ~2,700 h in a cold one. (Arithmetic from source constants,
  not a run.)
- GDD is scaled by the progress fraction, so calendar GDD looking normal does not let the
  stand advance.

## What is broken or missing for an AI agent

1. **Zoned stands use air temperature, whole fields use soil temperature (Medium).** Zoned
   fields carry no soil state, so `advanceAllZones` uses `(tMin + tMax)/2` while the whole-field
   path uses `field.soil.temperatureC`. In winter the soil is usually warmer than the air
   midpoint, so the same crop can accrue chill at different rates depending on whether it is
   zoned - a warm winter can fail one representation and pass the other.
2. **The legacy estimate is retrospective (Medium).** `chillingHoursSincePlanting` applies
   today's soil temperature to all elapsed days; a single cold snap makes a warm winter look
   fully chilled for stands without the persisted counter. It is only a fallback for legacy
   stands, but it is the published function the prompt names.
3. **No chill is credited before the Night tick of the planting day and none is forecast**
   (Low) - the agent cannot see the projected seasonal total (see stage 1).
4. **The warm-night share means a "warm winter" is not a hard zero** (Low): 0.15 × 24 h/night
   still accrues, so over a long enough stand a warm winter could eventually satisfy 600 h - the
   failure depends on horizon, which the status does not say.

## How to fix

- Use the same soil-temperature authority for zoned stands (carry a zone soil temperature or
  the field's soil read into `advanceAllZones`).
- Make the legacy fallback integrate day-by-day weather (or refuse and report `unknown` when
  the counter is absent) instead of applying the current temperature retroactively.
- Publish the projected chill total for the remaining season.
