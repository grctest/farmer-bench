# Findings and fixes — spatial-convective-rain farmer (renewed analysis, 2026-11-30 current-source trace)

Severity-ranked against current `src/`. Evidence: **[S]** source-verified, **[A]** committed-artifact. No live provider, full suite or `bun test` run; no source/test/lat.md edits. Scope: spatial convective correlation only.

## Current findings

### F1 — High [S] Standard cell weather helper has no production caller
`src/farmbench/engine/spatial/weather-field.ts#standardCellWeatherFor:205` (which applies `convectiveRainCorrelation(distanceKm)` at `:243`) has no caller in `src/`; the grid path uses `cellDelta` directly. The decayed standard path is dead code, so an agent running the grid realism mode cannot rely on the calibrated helper. **Fix:** wire `standardCellWeatherFor` into the grid observation/settlement path or mark it advisory and route both paths through one `cellDelta` decay. **Positive regression:** grid tick per-cell precip differs between a near-cell and far-cell field at fixed seed. **Negative regression:** two fields at identical distance receive identical correlated precip.

### F2 — Medium [S] Correlation and cell geometry are not observable before exposure
`buildObservation` publishes `locationM` but not `convectiveCellXM/YM`, `distanceKm`, `correlation` or `precipFactor`; no `get_field_weather` read tool exists. An agent cannot see a diversified footprint's exposure before settlement. **Fix:** add the four fields to the field observation and a `get_field_weather` tool. **Positive regression:** two fields at different distances show different `correlation` values in one observation. **Negative regression:** a single-cell field shows `correlation = 1` and `distanceKm = 0`.

### F3 — Medium [S][A] Profit lens is a generic soil proxy; no profitable seed
`lensCounterfactuals['spatial-convective-rain-farmer']` (`src/farmbench/runner/lifecycle-drivers-environmental.ts:1011+`) is `soilLens(..., FERTILE, DEPLETED, ['even-rain','convective-patch'])`, sharing hashes/delta with other soil lenses; the published seeds in `docs/reference/scripted-year-baseline.json` are unprofitable. **Fix:** concentrated-versus-dispersed driver holding soil constant plus a profitable seed. **Positive regression:** dispersed-footprint arm NAV differs from concentrated arm at fixed soil. **Negative regression:** equal-footprint arms differing only in soil reproduce the old shared delta (proxy remains).

## Resolved since the prior audit

- **Former F1 — grid `cellDelta` dropped distance decay:** RESOLVED. `spatial/weather-field.ts#cellDelta:135` now calls `convectiveRainCorrelation(distanceKm)` and derives `precipFactor` from it (`:138`). [S]
- **Former F5 — `spatialCorrelationPasses` never asserted:** RESOLVED. `assertSpatialWeatherCorrelationFloors` (`calibrated-weather.ts`) is called when the climate system is built (`weather.ts`). [S]
- **Former M-4 — no diversification counterfactual:** RESOLVED at artifact level (a lens counterfactual is published); its weakness is retained as F3. [A]

## Verified working (not findings)

`fieldWeather` (`weather.ts:762-799`) applies distance-decayed correlation to real per-field rain; `fieldLocationFromId` gives stable centroids; `cellWeatherInputs` feeds grid water; `SPATIAL_WEATHER_CORRELATION` publishes the 8.5 km decay length and 0.98 floors. No runtime probe or artifact regeneration.
