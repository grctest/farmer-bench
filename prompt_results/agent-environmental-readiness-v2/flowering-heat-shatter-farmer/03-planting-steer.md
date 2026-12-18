# Stage 3 - Planting steer

## What works (source-verified)

- `plant_field` books a real planting order and stand; earlier or later
  planting shifts the GDD clock, and because the weather differs, the actual
  anthesis date shifts with it. The heat window is therefore genuinely a
  function of the planting decision.
- Planting windows, final planting dates and late-planting slopes price the
  trade-off (`src/farmbench/engine/timing-curves.ts#PLANTING_SLOPES`, lines
  39-170; `#calibratedPlantingYieldFactor`, lines 172-200; `#finalPlantingCoverage`),
  so steering away from heat is not free.
- `get_crop_guide` publishes planting/optimal/harvest windows and the GDD
  target at each stage fraction (`observability.ts` lines 1688-1731,
  1758-1770), which is enough to hand-compute a crude anthesis date.

## Gaps for an agent

- The flowering-date projection is still fixed-rate (`CALIBRATED_DAILY_GDD`)
  and is recomputed to the same value every tick; no production caller passes
  the weather series the function accepts, and `projectedAnthesisDayPercentiles`
  has no caller (`phenology.ts` lines 22-104, 467-470, 755-758). By the time
  heat is visible in the 7-day forecast, the planting date is locked (Medium,
  M2; Low, L5).
- No tool compares candidate planting days by projected anthesis window, and
  the crop's heat threshold is unpublished, so the comparison has no target
  (Medium, M3).
- The planted stand's `predictedFloweringDay` is a stand field, not a planting
  quote: the agent sees it only after booking, not when choosing the day.

## Verdict

**Reachable and functional**: planting date changes the outcome. The
information to steer it is still imperfect - a fixed-rate projection, no
anthesis percentiles, no published threshold. No runtime probe was run.
