# Stage 2 - Correlated storm draw

## What works (source-verified)

- `src/farmbench/engine/calibrated-weather.ts#convectiveRainCorrelation(distanceKm)`
  (259-267) is a real exponential decay, `exp(-d / 8.5)`, from
  `SPATIAL_WEATHER_CORRELATION.convectiveRainDecayKm = 8.5` (253-257), with a
  finite/non-negative distance guard. The same constant block pins 0.98
  temperature and solar floors.
- Each day has one seeded convective cell:
  `src/farmbench/engine/weather.ts#convectiveCellForDay(seed, day)` (384-396)
  draws a centroid on the shared `weather` stream (uniform indexes 0-2) and an
  intensity. Every field's correlation is computed against that same cell, so
  nearby fields move together and distant fields do not.
- `src/farmbench/engine/weather.ts#fieldWeather` (895-951) blends the two storm
  modes: `precipFactor = stratiformShare * residual + convectiveShare * (0.2 + 1.6 * correlation)`
  (918-923). This is a genuine correlated draw, not independent per-field
  noise.
- The floor assertion is now invoked when the climate system is built:
  `assertSpatialWeatherCorrelationFloors()` at `weather.ts` 1330 inside
  `createClimateSystem` (1322-1367), which `src/farmbench/engine/systems.ts`
  pushes at line 156. The previous report's "never called" half is resolved.

## Re-audit corrections

- The cell centroid is drawn within **+/-5 km**, not +/-10 km: the draw is
  `(uniform - 0.5) * CONVECTIVE_CELL_HALF_EXTENT_M` with the constant 10,000
  (weather.ts 369-396). The constant's name/comment overstate the extent (S11).
- The 8.5 km decay is a provisional, plan-supplied constant
  (`catalog/provisional.ts` 739-747, `exp(-d/8.5)`, confidence low); the unit
  test only asserts the literal (`tests/unit/engine/calibrated-weather.test.ts`
  101-106). Reachable, but not independently calibrated.

## Gaps for an agent

- **The floor assertion is still tautological.** `samePoint = convectiveRainCorrelation(0)`
  is exactly 1 for any positive decay, so `spatialCorrelationPasses(samePoint, samePoint)`
  cannot detect a wrong decay scale (calibrated-weather.ts 281-293; S8).
- **The temperature/solar floors are never measured.** Nothing computes a
  spatial temperature or solar correlation; per-field temperature carries an
  independent +/-1 C offset and solar is the regional value unchanged
  (weather.ts 911-925, 942-950; S3).
- **No tool publishes the day's cell.** No registry tool calls
  `convectiveCellForDay` or `convectiveRainCorrelation` except
  `get_spatial_exposure`, which only uses pairwise distances, not the cell
  (S12). Realized exposure can only be inferred from local weather after the
  fact.

## Verdict

**Exposed, reachable and functional**; the correlation draw is real and
distance-decayed, but the guard does not protect the calibration and the
temperature/solar half of the declared model is unimplemented.
