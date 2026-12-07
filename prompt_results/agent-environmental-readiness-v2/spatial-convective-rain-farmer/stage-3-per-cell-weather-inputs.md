# Stage 3 - Per-cell weather inputs

Question: does each field consume its own cell's rain rather than one uniform farm value?

## Design intent

`lat.md/weather.md` "Field weather": `fieldWeather` derives field conditions and `cellWeatherInputs` applies spatial effects. `lat.md/spatial-realism.md` "Grid truth": `applyGridTickToState` advances per-cell rasters on the 1 m grid.

## What works

- `fieldWeather` (`src/farmbench/engine/weather.ts:843`) computes the distance from the field location to the day's convective cell, turns it into `convectiveRainCorrelation`, and blends stratiform residual rain with convective rain scaled by correlation. Different fields therefore receive different rain on the same day.
- `weatherForField` -> `settleFieldWeatherAndSoil` (`src/farmbench/engine/agronomy-field-weather.ts`) feeds that field-local weather into soil water, frost and drainage.
- In the grid path, `applyGridTickToState` (`src/farmbench/engine/spatial/grid-tick.ts:686`) calls `cellDelta` with the day's `convectiveCell` and the field centroid, then `cellWeatherInputs`. `cellGeometryFor` (`src/farmbench/engine/spatial/weather-field.ts:88`) computes per-cell distance and correlation, and `cellDelta` uses `(0.3 + 1.4 * geometry.correlation) * residual` for its precip factor (`weather-field.ts:251`). Distance decay is present in the live grid path.
- `cellWeatherInputs` (`weather-field.ts:296`) multiplies day precip by the cell factor and applies the temperature delta; the result feeds `waterCellTick`.

## What is broken or missing for an AI agent

- `standardCellWeatherFor` (`weather-field.ts:347`) has no production caller (only an authority-map entry). It duplicates the precip-factor and hail-swath math already inside `cellDelta`, so there are two drifting implementations of the same concept.
- `cellWeatherInputs` silently ignores `delta` whenever a `standard` argument is supplied. No production caller passes `standard` today, but the API lets a future caller bypass the live per-cell delta without warning.
- `cellDelta` ignores `ConvectiveCell.intensity`; every storm is treated as full-strength for the precip factor, while `fieldWeather` uses intensity. Field-level and cell-level weather can disagree on the same day.
- Within a field, the per-cell correlation varies only at the metre scale (the decay is kilometres), so the real spatial signal is between fields, not within one field. The grid layer is fine for soil heterogeneity but is not where diversification risk lives; an agent might over-read it.

## How to fix

- Delete `standardCellWeatherFor`, or make `cellWeatherInputs` use it as the single implementation and remove the duplicate branch.
- Make `cellWeatherInputs` reject or explicitly document the ignored `delta` when `standard` is provided.
- Thread `ConvectiveCell.intensity` into `cellDelta`'s precip factor so both layers scale alike.
