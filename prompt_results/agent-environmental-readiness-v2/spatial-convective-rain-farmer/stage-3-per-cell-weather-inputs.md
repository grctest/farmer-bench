# Stage 3 — Per-cell weather inputs

Each field must consume its own cell's rain rather than one uniform farm value.

## What works
`cellWeatherInputs` returns per-cell `precipMm`, `tMinC`, `tMaxC` and is fed by `cellDelta` in the grid tick (`src/farmbench/engine/spatial/weather-field.ts:156-171`). `fieldWeather` provides the equivalent field-level view (`weather.ts:744-800`), and `settleFieldWeatherAndSoil` resolves it per field (`agronomy-field-weather.ts:94-103`).

## What is broken or missing for an agent
Because `cellDelta` lacks distance decay (Stage 2), the per-cell rain differences are pure noise rather than correlated storm structure. There is also no `get_field_weather` tool to read a cell's inputs.

## Fix
Apply the shared correlation helper in `cellDelta` and add the field-weather read tool (`findings-and-fixes.md#F1,F3`).

## Evidence
[S] source-verified. Design basis: `lat.md/spatial-realism#Grid truth`, `lat.md/weather.md#Per-field weather and soil settlement`.

## Renewal (current source)

Stage is functional: `cellWeatherInputs` (`spatial/weather-field.ts:156-171`) feeds per-cell precip/temperature from the now-decayed `cellDelta`, and `settleFieldWeatherAndSoil` resolves per-field weather. The decayed `standardCellWeatherFor` (`:205`) still has no production caller (F1).
