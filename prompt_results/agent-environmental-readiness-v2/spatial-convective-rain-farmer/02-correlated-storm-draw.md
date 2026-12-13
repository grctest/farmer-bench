# Stage 2 - Correlated storm draw

Goal: one convective storm per day whose rain impact decays with distance, so neighbouring
fields flood or dry together.

Status: **works; the storm itself is never exposed to the agent.**

## What works

- One seeded convective cell per day: `convectiveCellForDay(seed, day)` draws `xM`, `yM`
  (uniform in ±10,000 m) and `intensity` (uniform 0..1) on the shared `weather` stream
  (`src/farmbench/engine/weather.ts:339`). It is a pure function of `(seed, day)`, so replay
  is exact.
- The same cell feeds the regional convective gust in `dailyWeather`
  (`weather.ts:424`), so the storm that drives per-field rain also drives wind.
- Distance decay is explicit: `convectiveRainCorrelation(d) = exp(-d / 8.5 km)` with a 8.5 km
  scale (`src/farmbench/engine/calibrated-weather.ts:250`, `:257`).
- `fieldWeather` converts distance to a correlation and blends a convective share with a
  stratiform residual (`weather.ts:866`-`876`): a wet day with high cell intensity is strongly
  distance-shaped, a dry or fully stratiform day is spatially flat.
- The floors are asserted when the climate system is built: `createClimateSystem` calls
  `assertSpatialWeatherCorrelationFloors` (`weather.ts:1296`), which checks the two 0.98
  countywide targets and that same-point rain correlation passes
  (`calibrated-weather.ts:278`).

## What is broken or missing for an AI agent

1. **Temperature correlation is not distance-correlated.** `fieldWeather` draws
   `tempOffset` as an independent uniform per `fieldId` (salt 0) and the precip residual as an
   independent uniform per `fieldId` (salt 1) (`weather.ts:864`, `:874`). Only the convective
   *share* carries distance decay. Two fields metres apart can differ by ±1 °C from noise
   alone, and `SPATIAL_WEATHER_CORRELATION.minimumTemperatureCorrelation` (0.98) is never
   measured against any generated series - `spatialCorrelationPasses` is only called with
   the same-point rain value inside the assertion (`calibrated-weather.ts:284`). See SCR-02.
2. **The decay scale is unvalidated.** `assertSpatialWeatherCorrelationFloors` would accept a
   negative decay (same-point is `exp(0) = 1`), which would make correlation *grow* with
   distance; zero decay only throws indirectly through NaN. See SCR-04.
3. **The storm position/intensity is not observable.** No tool returns
   `convectiveCellForDay`; `get_spatial_exposure` returns only long-run pairwise correlation
   (`quotes.ts:968`-`982`). The agent can see local weather per field but cannot see which
   fields are under the cell today, which is the decision-relevant input for prioritizing or
   moving water. See SCR-06.
4. **A persisted centroid is only half honoured in the grid path.** `fieldWeather` uses
   `profile.locationM` when present (`weather.ts:866`), but `updateDirtyChunks` passes the
   persisted location into `cellDelta` only when `microclimateGridCouplingEnabled` is set
   (`src/farmbench/engine/spatial/grid-tick.ts:1317`), otherwise cell geometry uses
   `fieldLocationFromId` (`grid-tick.ts:643`). Reads and grid settlement can therefore
   disagree about where a field is. See SCR-09.

## Fix

- Validate the decay in `assertSpatialWeatherCorrelationFloors`
  (`calibrated-weather.ts:278`): require `Number.isFinite(decayKm) && decayKm > 0` and
  `convectiveRainCorrelation(decayKm) < samePoint`.
- Make the per-field temperature anomaly distance-decayed (a shared storm-anchored anomaly
  plus the microclimate profile as the only local offset), keyed on a new salt so existing
  draws are untouched; publish the measured correlation in the calibration report.
- Expose the current cell read-only on `get_spatial_exposure`.

Positive regression: adjacent fields share temperature anomalies and the agent can see today's
storm exposure.

Negative regression: microclimate elevation/frost-pocket offsets still differentiate fields,
and no existing seed/day draw moves.
