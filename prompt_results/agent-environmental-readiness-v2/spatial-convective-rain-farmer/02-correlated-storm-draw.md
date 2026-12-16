# Stage 2 - Correlated storm draw

## What works (source-verified)

- `src/farmbench/engine/calibrated-weather.ts#convectiveRainCorrelation(distanceKm)`
  is a real exponential decay, `exp(-d / 8.5)`, from
  `SPATIAL_WEATHER_CORRELATION.convectiveRainDecayKm = 8.5`, with a finite,
  non-negative distance guard. `SPATIAL_WEATHER_CORRELATION` also pins 0.98
  countywide floors for temperature and solar.
- Each day has one seeded convective cell:
  `src/farmbench/engine/weather.ts#convectiveCellForDay(seed, day)` draws a
  centroid within +-10 km (uniform stream `weather`, indexes 0-2) and an
  intensity. Every field's correlation is computed against that same cell, so
  nearby fields move together and distant fields do not.
- `src/farmbench/engine/weather.ts#fieldWeather` blends the two storm modes:
  `precipFactor = stratiformShare * residual + convectiveShare * (0.2 + 1.6 * correlation)`,
  where `convectiveShare` is the cell intensity on a wet day. This is a genuine
  correlated draw, not an independent per-field noise.
- `assertSpatialWeatherCorrelationFloors` runs when the climate system is built
  (prompt note; `assertSpatialWeatherCorrelationFloors` in calibrated-weather.ts
  line 281).

## Gaps for an agent

- No tool publishes the day's cell centroid, intensity, or a field's
  correlation/distance. Diversification can only be inferred from realized
  weather after the fact (Medium).
- The correlation guard is tautological: with `samePoint = exp(0) = 1`, the
  `spatialCorrelationPasses(samePoint, samePoint)` check can never fail for any
  positive decay length; it does not pin the 8.5 km scale (Low).

## Verdict

**Exposed, reachable and functional**; calibration is real but the guard does
not protect it.
