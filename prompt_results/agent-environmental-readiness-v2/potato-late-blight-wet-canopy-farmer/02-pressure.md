# Stage 2 — Pressure

**Question.** Does `potatoBlightPressure` derive pressure from seeded mild wet days and rotation
memory?

## What works (source-verified)

- `src/farmbench/engine/crop-quality.ts#potatoBlightPressure` is a bounded 0..1 function:
  `meanC = (tMinC + tMaxC)/2`, a provisional 10–30 °C envelope ramping 10–15 and 25–30 and flat
  at 15–25; `moisture = min(1, max(0, precipMm)/4)`; a stage canopy table
  (`planted 0, emergence 0.2, vegetative 0.65, flowering 1, grain_fill 0.9, mature 0.45, failed 0`);
  and `rotation = min(0.25, max(0, priorPotatoSeasons) * 0.08)`; result
  `clamp((0.75 * temperature * moisture + rotation) * canopy[stage], 0, 1)` (`:65-104`).
- The Agronomy Night pass calls it live for potato stands with **field-local seeded weather** and
  stage: `src/farmbench/engine/agronomy.ts:1541-1553` passes `localWeather.tMinC/tMaxC/precipMm`,
  suppresses precipitation under drought, and counts prior potato seasons from
  `field.fieldHistory`. It persists `fieldCropQuality('potato', blightPressure)` at `:1567-1570`
  (Night only), and the same pressure multiplies stand quality at `:1756-1758` through
  `potatoBlightQuality`.
- Weather is seeded and regime-aware: `lat.md/weather.md#Daily weather` documents
  `dailyWeather`/`weatherForStateRead` as the governed generator, so the pressure's tMin/tMax and
  precipitation are reproducible under a fixed seed. `priorPotatoSeasons` comes from the persisted
  four-season history (`field-history.ts:45`), so rotation memory is live and bounded.
- The general disease channel is also live for potato: `PEST_PROFILES.potato_late_blight`
  (`pests.ts:427-441`, base 7.2 °C, upper 29 °C, 320 DD, 10 h leaf-wetness threshold, action 0.15)
  feeds `diseaseInfectionPressure` / `pestDegreeDayPressure` (`pests.ts:970-1025`) and
  `pestPressureComponents` in agronomy (`:1650-1678`). The two channels use the same seeded
  weather, so pressure is not fabricated.

## Gaps (source-verified)

- **Moisture ignores humidity and leaf wetness.** `moisture = min(1, precipMm/4)` uses a single
  day's rain only. A mild, foggy, dew-soaked day with no rain reads as `moisture = 0`, so
  `(0.75 * temperature * moisture + rotation) * canopy` collapses to the rotation sliver even
  though `src/farmbench/engine/pests.ts#leafWetnessHours`, `#pestWeatherGrowthFactor` and the
  catalog RH model already publish canopy wetness hours. This is the core crop-specific mismatch
  for the "wet **canopy**" lens.
- **Rotation memory is un-calibrated with the interval authority.** `priorPotatoSeasons` is a raw
  count of potato entries, capped flat at 0.25 by `+0.08` each, with no decay for seasons ago and
  no use of `ROTATION_INTERVAL_YEARS.potato = 3` or
  `crop-quality.ts#rotationPathogenPressure`/`#diseaseIntervalInoculum`. It also adds **outside**
  the temperature×moisture product (`0.75*t*m + rotation`), so an old potato season raises
  pressure on a cold or dry day. A second, separate rotation bump is applied only at harvest via
  `solanaceousSuccessorPressure(field.fieldHistory) * 0.5`
  (`crop-completion-harvest.ts:1106-1119`), so the same history is priced twice, at two different
  times, through two different helpers.
- **No incubation/multi-day state.** Pressure is instantaneous per day; there is no tracked
  infection accumulation for this dedicated blight channel (the general disease channel does
  accumulate via `stand.infectionPressure`, but that is a separate value).

## Fix

- `src/farmbench/engine/crop-quality.ts#potatoBlightPressure`: add optional
  `leafWetnessHours` and `relativeHumidityPct` inputs and derive `moisture` from a blend of
  precipitation and wetness hours (e.g. `max(precipMm/4, wetHours / profile.leafWetnessThresholdHours)`),
  using `PEST_PROFILES.potato_late_blight.leafWetnessThresholdHours` as the single threshold.
- Add optional `priorPotatoSeasonAges` (years since each potato season) and replace the flat count
  with `diseaseIntervalInoculum({ history, cropId: 'potato', intervalYears: ROTATION_INTERVAL_YEARS.potato })`;
  move the rotation term inside the temperature×moisture product so it cannot act on an
  unsuitable day.
- `src/farmbench/engine/agronomy.ts:1541-1553`: pass the wetness and humidity already computed for
  the tick (`cropWeatherStress` returns `leafWetnessHoursValue` at `:1612-1618`) and the bounded
  history, so the dedicated blight channel and the general disease channel read the same truth.
- Remove or fold the harvest-time `solanaceousSuccessorPressure` bump in
  `crop-completion-harvest.ts:1113-1117` into the single persisted pressure to avoid double
  counting; keep one authority and cite it in lot provenance.

## Evidence

`crop-quality.ts#potatoBlightPressure :65-104`, `#ROTATION_INTERVAL_YEARS :1680-1696`,
`#rotationPathogenPressure :1722-1749`, `#diseaseIntervalInoculum :1779-1810` ·
`agronomy.ts:1541-1570, 1612-1618, 1756-1758` · `pests.ts#leafWetnessHours :878-903`,
`#pestWeatherGrowthFactor :933-964`, `#diseaseInfectionPressure :970-1003`,
`PEST_PROFILES.potato_late_blight :427-441` ·
`crop-completion-harvest.ts:1106-1119` · `lat.md/weather.md#Daily weather` ·
`lat.md/crops.md#Crop quality and rotation memory`.
