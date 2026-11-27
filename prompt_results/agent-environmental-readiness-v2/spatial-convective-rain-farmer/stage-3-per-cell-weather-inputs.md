# Stage 3 — Per-cell weather inputs

**Verdict: PARTIALLY FUNCTIONAL — live only in the opt-in grid; dead in standard.**

- `src/farmbench/engine/spatial/weather-field.ts#cellWeatherInputs` (`:156-171`) converts a day-level precip/temp slice into per-cell inputs (`precipMm × delta.precipFactor`, `tMinC/tMaxC + delta.tempDeltaC`). It is called from `src/farmbench/engine/spatial/grid-tick.ts:565-584`, where `waterCellTick` consumes the per-cell precipitation — a real state mutation in `realism_v1`.
- `src/farmbench/engine/agronomy-field-weather.ts#settleFieldWeatherAndSoil:94-103` is the standard-ruleset equivalent: it resolves `weatherForField` per field, which calls `fieldWeather` (stage 2). So standard runs do consume cell-specific rain, just at field granularity rather than grid-cell granularity.
- **Finding (source-verified):** `src/farmbench/engine/spatial/weather-field.ts#standardCellWeatherFor` (`:193-251`) is the helper that would apply `convectiveRainCorrelation` at cell resolution in a standard run, but a grep across `src/` finds **no caller** — it is dead. The cited `cellWeatherInputs` mechanic (`lat.md/weather.md#Field weather`) is thus live only behind `--ruleset realism_v1` (root `README.md:14`).
- **Finding:** `README.md:14` insists standard runs are bit-identical with or without realism code present; that contract explains why the correlated per-cell path cannot simply be enabled in standard without a comparability decision.

Design intent: `lat.md/spatial-realism.md#Grid truth`; `lat.md/weather.md#Field weather`.
