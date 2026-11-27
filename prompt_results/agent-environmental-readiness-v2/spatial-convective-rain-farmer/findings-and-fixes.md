# Findings and fixes — spatial-convective-rain farmer

Severity-ranked, source-verified findings.

## H-1 (High) — Grid path drops distance decay from convective rain
**Evidence:** `src/farmbench/engine/spatial/weather-field.ts#cellDelta:127-128` uses `precipFactor = 0.9 + 0.2 * uniform(...)` per cell, with no distance-to-cell term, and `cellWeatherInputs:156-171` feeds that factor to `waterCellTick` in `src/farmbench/engine/spatial/grid-tick.ts:565-584`. The calibrated decay lives in `calibrated-weather.ts#convectiveRainCorrelation:244` and is used only by `weather.ts#fieldWeather:752` and the dead `standardCellWeatherFor:231`.
**Fix:** derive `cellDelta`'s precip factor from `convectiveRainCorrelation(distanceKm)` using the same daily `convectiveCellForDay` centroid as `fieldWeather`, so grid and field paths share one storm geometry.

## M-1 (Medium-High) — `standardCellWeatherFor` is dead code
**Evidence:** `src/farmbench/engine/spatial/weather-field.ts#standardCellWeatherFor:193-251` has no caller anywhere in `src/` (grep confirms definition only).
**Fix:** either wire it into the standard observation/field path as the documented per-cell read, or mark it explicitly advisory in `lat.md/weather.md` so agents do not assume it is live.

## M-2 (Medium-High) — Correlation/cell geometry is not observable before exposure
**Evidence:** `fieldLocationFromId` output is published (`observe-views.ts:1918-1934`) but `convectiveCellForDay` (`weather.ts:280-296`) and `convectiveRainCorrelation` values are not in `buildObservation` or any tool; `quotes.ts:904` uses the helper only for contract pricing.
**Fix:** add `convectiveCellXM/YM`, `distanceKm`, `correlation` and `precipFactor` to the field observation and a `get_field_weather` read tool.

## M-3 (Medium) — No diversification counterfactual or profit proof
**Evidence:** `docs/reference/scripted-year-baseline.json` seed 1 unprofitable; field positions are hash-derived (`weather.ts:1253-1265`) and no lens tool changes footprint.
**Fix:** publish a fixed-seed concentrated-vs-dispersed counterfactual and a lens tool that reports pairwise field correlation, subject to the comparability contract in `README.md:14`.

## L-1 (Low) — `spatialCorrelationPasses` never asserted
**Evidence:** `calibrated-weather.ts#spatialCorrelationPasses:254-263` has no production caller.
**Fix:** assert it in the climate tick for the temperature/solar floors.

## Verified as working
`fieldWeather` applies distance-decayed correlation to real per-field precipitation (`weather.ts:750-784`); field positions are stable and exposed (`weather.ts:1253-1265`, `observe-views.ts:1918-1934`); `cellWeatherInputs` mutates grid water in realism_v1 (`grid-tick.ts:565-584`).
