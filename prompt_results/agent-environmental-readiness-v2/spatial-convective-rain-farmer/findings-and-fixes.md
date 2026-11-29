# Findings and fixes — spatial-convective-rain farmer (re-run against current source)

Severity-ranked against current `src/`. Evidence: **[S]** source-verified, **[R]** runtime-probed, **[A]** committed-artifact.

## Current findings

### F1 — High [S][R] Realism grid path drops distance decay from convective rain
`src/farmbench/engine/spatial/weather-field.ts#cellDelta:112-149` still uses `precipFactor = 0.9 + 0.2 * uniform(...)` (`:127-128`) with no distance term; `cellWeatherInputs` (`:156-171`) feeds that factor into grid water in `scheduler/grid-tick.ts`. The calibrated decay lives in `calibrated-weather.ts#convectiveRainCorrelation:244` and is used by `weather.ts#fieldWeather:744-800` and the dead `standardCellWeatherFor:193-251`. Runtime probe confirmed the helper decays 1.0 → 0.368 → 0.135 at 0/8.5/17 km, so the gap is pure wiring. **Fix:** derive `cellDelta`'s factor from `convectiveRainCorrelation(distanceKm)` using the same `convectiveCellForDay` centroid as `fieldWeather`.

### F2 — Medium-High [S] `standardCellWeatherFor` is dead code
`weather-field.ts#standardCellWeatherFor:193-251` has no caller in `src/` (definition only). **Fix:** wire it into the standard per-cell observation path or mark it advisory in `lat.md/weather.md#Field weather`.

### F3 — Medium-High [S][R] Correlation and cell geometry are not observable before exposure
`buildObservation` publishes `locationM` (`observe-views.ts:1964-1978` per the field view) but not `convectiveCellXM/YM`, `distanceKm`, `correlation` or `precipFactor`; runtime probe found no `get_field_weather` tool and forecast rows lack band/streak fields. **Fix:** add the four fields to field observation and a `get_field_weather` read tool.

### F4 — Medium [S][A] Counterfactual is a generic soil proxy; no profitable year
`lensCounterfactuals.spatial-convective-rain-farmer` (`scripted-year-baseline.json:853-860`, seed 3, delta 142,479, pass true) comes from `soilLens(..., FERTILE, DEPLETED, ['even-rain','convective-patch'])` (`lifecycle-drivers-environmental.ts:1011+`), with hashes identical to five other lenses; all three reference seeds are unprofitable (`:21,:31,:41`). **Fix:** concentrated-versus-dispersed driver holding soil constant plus a profitable seed.

### F5 — Low [S] `spatialCorrelationPasses` never asserted
`calibrated-weather.ts#spatialCorrelationPasses:254-263` has no production caller. **Fix:** assert the 0.98 temperature/solar floors in the climate tick.

## Now fixed since the previous audit

- **Former M-4 — no diversification counterfactual at all:** RESOLVED at artifact level (counterfactual published); its weakness is retained as F4. [A]

## Verified working (not findings)

`fieldWeather` applies distance-decayed correlation to real per-field rain (`weather.ts:762-799`); field positions are stable via `fieldLocationFromId` (`:1267`); `cellWeatherInputs` mutates grid water in realism_v1; correlation values decay as calibrated [R]; `SPATIAL_WEATHER_CORRELATION` publishes an 8.5 km decay length and 0.98 floors (`calibrated-weather.ts:237-241`). No provider invoked; no source, config or artifact modified.
