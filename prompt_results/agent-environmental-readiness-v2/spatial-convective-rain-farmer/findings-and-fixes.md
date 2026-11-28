# Findings and fixes — spatial-convective-rain farmer (current re-audit)

Severity-ranked against current `src/`. Evidence: **S** source-verified, **R** runtime-probed, **A** committed-artifact.

## F-1 (High) — Grid path drops distance decay from convective rain [S]
`spatial/weather-field.ts#cellDelta:127-128` still uses `precipFactor = 0.9 + 0.2 * uniform(...)` with no distance term; `grid-tick.ts:565,575` feeds that factor into `cellWeatherInputs`/`waterCellTick`. The calibrated decay lives in `calibrated-weather.ts#convectiveRainCorrelation:244` and is used only by `weather.ts#fieldWeather:752` and the dead `standardCellWeatherFor:231`. Runtime probe confirmed the helper itself decays correctly (1.0 → 0.37 → 0.14 at 0/8.5/17 km), so the gap is purely wiring. **Fix:** derive `cellDelta`'s factor from `convectiveRainCorrelation(distanceKm)` using the same `convectiveCellForDay` centroid as `fieldWeather`.

## F-2 (Medium-High) — `standardCellWeatherFor` is dead code [S]
`weather-field.ts#standardCellWeatherFor:193-251` has no caller in `src/`. **Fix:** wire it into the standard observation/field path as the documented per-cell read, or mark it advisory in `lat.md/weather.md`.

## F-3 (Medium-High) — Correlation/cell geometry is not observable before exposure [S]
`buildObservation` publishes `locationM` (`observe-views.ts:1964-1978`) but not `convectiveCellXM/YM`, `distanceKm`, `correlation` or `precipFactor`, and no `get_field_weather` tool exists. `quotes.ts:904` uses the helper only for contract pricing. **Fix:** add the four fields to the field observation and a `get_field_weather` read tool.

## F-4 (Medium) — Counterfactual is a generic soil proxy; no profitable year [S,A]
`lensCounterfactuals.spatial-convective-rain-farmer` (scripted-year-baseline.json, seed 3, delta 142479, pass true) comes from `soilLens(..., FERTILE, DEPLETED, ['even-rain','convective-patch'])` (`lifecycle-drivers-environmental.ts:1007-1013`), with hashes identical to six other lenses; all reference seeds are unprofitable. **Fix:** concentrated-vs-dispersed driver holding soil constant, profitable seed.

## F-5 (Low) — `spatialCorrelationPasses` never asserted [S]
`calibrated-weather.ts#spatialCorrelationPasses:254-263` has no production caller (definition only). **Fix:** assert temperature/solar floors in the climate tick.

## Resolved (previously reported, no longer reproduces)
- **Old M-4 — no diversification counterfactual at all:** RESOLVED at artifact level (counterfactual published); its weakness is F-4.

## Verified working (not findings)
`fieldWeather` applies distance-decayed correlation to real per-field rain (`weather.ts:749-784`); field positions are stable and exposed (`weather.ts:1253`, `observe-views.ts:1964-1978`); `cellWeatherInputs` mutates grid water in realism_v1 (`grid-tick.ts:575-584`); correlation values decay as calibrated (runtime probe).
