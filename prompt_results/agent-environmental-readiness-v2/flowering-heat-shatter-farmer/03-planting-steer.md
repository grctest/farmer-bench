# Stage 3 - Planting steer

## What works (source-verified)

- `plant_field` books a real planting order and stand; earlier or later planting
  shifts the GDD clock and therefore the flowering date, so the heat exposure
  of anthesis really changes with the planting decision.
- Planting windows, final planting dates and late-planting yield slopes price
  the trade-off (`src/farmbench/engine/timing-curves.ts#PLANTING_SLOPES`,
  `#calibratedPlantingYieldFactor`, `#finalPlantingCoverage`), so steering away
  from heat is not free.

## Gaps for an agent

- The flowering-date projection is not weather-updated
  (`CALIBRATED_DAILY_GDD`), so the agent's steer is based on a normal year, not
  the actual forecast; by the time heat is visible, the planting date is locked
  (Medium).
- No tool compares candidate planting days by projected anthesis window.

## Verdict

**Reachable and functional**: planting date changes the outcome; the information
to steer it is imperfect.
