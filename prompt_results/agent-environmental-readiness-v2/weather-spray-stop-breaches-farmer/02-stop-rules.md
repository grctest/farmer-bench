# Stage 2 — Stop rules

Question: does rain or wind genuinely trigger a mid-job stop?

## What works

- **source-verified** `src/farmbench/engine/spray-ticket-terms.ts#weatherForSprayStop({seed,
  fieldId, day})` resolves field-local weather via `fieldWeather(dailyWeather(seed, day), ...)`
  and returns `windKph: windMs × 3.6` plus `precipMm`.
- **source-verified** `sprayStopBreach({effectData, weather})` returns `breached` with reasons
  `wind` when `windKph > rule.windKphMax` and `rain` when `precipMm > rule.rainRisk`; a ticket
  with no stop rule never breaches.
- **source-verified** the comparison uses the same seeded weather as agronomy, not a caller
  reading.

## Gaps

- The cutoff comparison is against the day's *total* precipitation and the day's wind, not the conditions during the hours actually worked; a morning pass and a night pass on one day get identical values.
- There is no soil/leaf-wetness or temperature/inversion stop, only wind and rain.

## Fix

- Resolve the weather at the phase/round of the pass (the clock is available at completion) and add inversion and temperature cutoffs from the label table.
