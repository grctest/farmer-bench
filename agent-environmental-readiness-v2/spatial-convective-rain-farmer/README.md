# Spatial-convective-rain farmer — agentic-readiness audit (v2, original analysis)

**Verdict: Partially ready.** Distance-decayed convective correlation is genuinely live in the standard ruleset: each field consumes its own `fieldWeather` precipitation scaled by `exp(-d/8.5 km)` from a seeded convective cell, and that field rain drives soil water and yield. The remaining core gap is **agency**: field positions are hash-derived from field IDs and no tool writes `locationM`/`microclimate`, so the agent cannot actually diversify or concentrate a footprint; the sub-field `cellWeatherInputs` path is realism_v1-only and lacks distance decay.

**Lens:** distance-decayed convective-rain correlation makes neighbouring fields flood or dry together, changing the value of diversification; 365-day, fixed-seed, public tool surface. No live model provider was invoked.

## Stage docs

1. [Field location and zones](stage-1-field-location-and-zones.md)
2. [Correlated storm draw](stage-2-correlated-storm-draw.md)
3. [Per-cell weather inputs](stage-3-per-cell-weather-inputs.md)
4. [Diversified versus concentrated exposure](stage-4-diversified-versus-concentrated-exposure.md)
5. [Settlement and profit](stage-5-settlement-and-profit.md)

## Key design docs

- `lat.md/weather.md#Field weather` — per-field rain, frost, hail, drift.
- `lat.md/spatial-realism.md#Field zones` / `#Grid truth` — zones/grid behind data presence and realism ruleset.
- `lat.md/precision-agronomy.md#Variable rate` — zone management.
- `lat.md/crops.md#Yield and harvest` — field-level water response.
- `lat.md/tool-domains.md`, `lat.md/tool-catalog.md` — spatial observation and field-zone tools.

## Key source symbols

- `src/farmbench/engine/calibrated-weather.ts#convectiveRainCorrelation` (:243), `#SPATIAL_WEATHER_CORRELATION` (:236).
- `src/farmbench/engine/weather.ts#fieldWeather` (:612), `#fieldLocationFromId` (:1132), `#convectiveCellForDay` (:280), `#weatherForField` (:685).
- `src/farmbench/engine/spatial/weather-field.ts#cellWeatherInputs` (:140), `#cellDelta` (:96).
- `src/farmbench/engine/spatial/grid-tick.ts` — `gridTickEnabled` (:291), `cellWeatherInputs` caller (:577), tick entry (:817).
- `src/farmbench/tools/registry/observability.ts#getFieldStatus` (:184), `get_field_microclimate` (:982), `get_zone_detail` (:380).
- Field profile declaration: `src/farmbench/engine/weather.ts:92-100` (`FieldWeatherProfile.locationM` at `:604`).

## What works

- Convective rain is distance-decayed and live per field in standard runs; field rain differs by location and reaches soil water/yield.
- Field positions, zones and local-versus-regional weather are readable through `get_field_microclimate`, `get_field_status` and `get_zone_detail`.
- Realism_v1 grid cells consume per-cell weather through `cellWeatherInputs`.

## What is broken / missing

- No tool writes `field.microclimate` or `locationM`; positions are `fieldLocationFromId` hashes, so diversification is not an agent decision.
- `cellWeatherInputs` applies only ±10% precip noise in realism_v1; it does not use `convectiveRainCorrelation`, so the cell-level path and the field-level correlation are separate mechanics.
- `SPATIAL_WEATHER_CORRELATION` countywide temperature/solar thresholds have no live consumer.
- No spatial-correlation counterfactual; example seed 1 unprofitable.

See [findings-and-fixes.md](findings-and-fixes.md).
