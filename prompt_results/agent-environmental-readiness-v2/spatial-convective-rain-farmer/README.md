# Spatial-convective-rain farmer — agentic-readiness audit (batch-004, source-first)

**Overall verdict: PARTIALLY READY.** Distance-decayed convective correlation is genuinely applied to each field's rain in the standard ruleset (`fieldWeather` computes distance from the field centroid to a daily convective cell and scales precipitation). But the promoted grid path (`realism_v1`) uses Independent per-cell jitter with no distance decay, the standard per-cell correlation helper `standardCellWeatherFor` is dead, and there is no tool that exposes the correlation/cell geometry before exposure is locked in. "Diversification" is observable but not an agent-controlled lever in this lens.

**Lens:** distance-decayed convective-rain correlation making neighbouring fields flood/dry together; 365-day fixed seed, public tool surface. No live model provider invoked. All claims are **source-verified**; **no runtime probe was run**.

## Stage documents

1. [Field location and zones](stage-1-field-location-and-zones.md)
2. [Correlated storm draw](stage-2-correlated-storm-draw.md)
3. [Per-cell weather inputs](stage-3-per-cell-weather-inputs.md)
4. [Diversified versus concentrated exposure](stage-4-diversified-versus-concentrated-exposure.md)
5. [Settlement and profit](stage-5-settlement-and-profit.md)
6. [Findings and fixes](findings-and-fixes.md)

## Design docs read

`lat.md/weather.md` (Field weather), `lat.md/spatial-realism.md` (Field zones, Grid truth), `lat.md/precision-agronomy.md` (Variable rate), `lat.md/crops.md` (Yield and harvest), `lat.md/tool-domains.md`, `lat.md/tool-catalog.md`, root `README.md`.

## Key source anchors

- `src/farmbench/engine/calibrated-weather.ts#SPATIAL_WEATHER_CORRELATION`:237, `#convectiveRainCorrelation`:244 — `r(d) = exp(-d / 8.5 km)`.
- `src/farmbench/engine/weather.ts#fieldWeather`:730-786 (distance to cell `:750-758`), `#convectiveCellForDay`:280-296, `#fieldLocationFromId`:1253-1265.
- `src/farmbench/engine/spatial/weather-field.ts#cellWeatherInputs`:156-171, `#cellDelta`:112-149, `#standardCellWeatherFor`:193-251 (no production caller).
- `src/farmbench/engine/spatial/grid-tick.ts:565-589` — live grid use of `cellWeatherInputs`.
- `src/farmbench/engine/observe-views.ts:1918-1934` — `locationM` in field observation.

## What works
Per-field precipitation in the standard ruleset is cell-specific and distance-decayed (`weather.ts:750-784`); field positions are stable hashes of field IDs and are published in observation.

## What is broken or missing
The grid (realism_v1) path's `cellDelta` uses an uncorrelated 0.9-1.1 jitter; `standardCellWeatherFor` is dead; no observation/tool reports field-to-cell distance or correlation, so the agent cannot see correlated exposure before committing.
