# Stage 6 - Harvest and grade

`manage_bees harvest`, `honeyGrade`, `harvestCapacity` - does weather-depressed
nectar reduce extractable honey, grade and settlement to cash?

## What works

- Harvest is a real, phase-gated action (Evening) with withdrawal checks,
  extraction/storage capacity booking and a honey lot mutation
  (`harvestApiaryHoney`, `registry-apiary-harvest.ts:62-160`).
- `harvestCapacity` (`apiary-quality.ts:913+`) bounds what can be extracted and
  stored from booked capacity, and the tool reports unbooked hives.
- `honeyGrade` (`apiary-quality.ts:128-...)` grades moisture, floral purity,
  crystallization, residue violation and smoke taint into A/B/C/processing with
  price multipliers, and `honeyGradeFromHiveState` derives the persisted hive
  inputs.
- Honey storage temperature follows ambient (`honeyStorageTempC`,
  `apiary-quality.ts:304-307`), so weather has a storage-quality path.

## What is broken or missing

1. **Grade does not respond to foraging weather.** Rain, wind and temperature
   change only honey quantity through `forageWeather`; grade is storage-,
   health- and taint-driven (`honeyGrade` inputs). A run of non-flyable days
   before harvest does not lower the grade, so weather-aware harvest timing has
   no grade edge. Severity: Medium (F32-04).
2. **Smoke taint is the only weather-linked grade path** (via the smoke index),
   so some weather affects grade while flight weather does not - an unexplained
   asymmetry for the agent.
3. **Harvest capacity is booked, not derived from the day's nectar.** The
   agent can book extraction capacity for more honey than the weather produced;
   the shortfall is only discovered at harvest.

## Fixes

- Either document explicitly that grade is storage/health-driven and remove it
  from the weather lens, or feed nectar stress into floral purity/moisture (for
  example low nectar-flow days raise moisture through less ripening) so
  weather-aware harvest timing has a grade edge.
- Publish expected extractable honey from current stores before booking
  capacity.
