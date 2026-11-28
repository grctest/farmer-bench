# Stage 3 — Per-cell weather inputs

Each field must consume its own cell's rain rather than one uniform farm value.

**Design intent:** `lat.md/spatial-realism.md#Grid truth` and `lat.md/weather.md#Field weather` describe per-cell weather feeding `waterCellTick`.

**What works (source-verified):** `cellWeatherInputs` (`spatial/weather-field.ts:156-171`) multiplies day precipitation by the cell factor and perturbs temperature, and `grid-tick.ts:575-584` feeds those inputs to real grid water/thermal ticks. The standard field path uses `fieldWeather` cell intensity and correlation (`weather.ts:749-784`).

**What is broken (source-verified, Medium-High):** `standardCellWeatherFor` (`weather-field.ts:193-251`) — the helper that *does* use `fieldLocationFromId`, `convectiveCellForDay` and `convectiveRainCorrelation` per cell — has no caller anywhere in `src/` (definition only). It is not the documented live per-cell read (F-2). **Fix:** either wire it into the standard observation/field path or mark it explicitly advisory in `lat.md/weather.md`.

**Verdict:** cell inputs mutate real grid state; the calibrated per-cell helper is dead code.
