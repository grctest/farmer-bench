# Stage 2 — Correlated storm draw

Convective cells must produce distance-decayed rain across nearby fields.

## What works
`convectiveCellForDay` draws a seeded centroid and intensity (`src/farmbench/engine/weather.ts:283-299`), and `fieldWeather` computes `distanceKm` from the field location, derives `correlation = convectiveRainCorrelation(distanceKm)`, and blends stratiform and convective shares into per-field precip (`:762-799`). `convectiveRainCorrelation` is `exp(-d/8.5 km)` (`calibrated-weather.ts:244-251`); runtime probe at 0/8.5/17 km returned 1.0/0.368/0.135.

## What is broken or missing for an agent
The realism grid path `cellDelta` (`spatial/weather-field.ts:127-128`) uses a uniform `[0.9,1.1]` precip factor with no distance term, so grid cells do not share the calibrated decay; `standardCellWeatherFor` (`:193-251`), which does use the decay, has no caller. This is `findings-and-fixes.md#F1,F2`.

## Fix
Derive `cellDelta`'s factor from `convectiveRainCorrelation` and the shared cell centroid; wire or retire `standardCellWeatherFor`.

## Evidence
[S] source-verified, [R] runtime-probed. `lat.md/weather.md#Field weather` documents the intended decay for both paths.

## Renewal (current source)

Stage is functionally complete for both paths: `cellDelta` (`spatial/weather-field.ts:135`) now derives `precipFactor` from `convectiveRainCorrelation(distanceKm)`, matching `fieldWeather`; correlation floors are asserted at climate build. The former grid-path gap is resolved; only the dead `standardCellWeatherFor` helper remains (F1).
