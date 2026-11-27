# Stage 2 — Correlated storm draw

**Verdict: FUNCTIONAL in the standard per-field path; NOT distance-decayed in the grid path.**

- `src/farmbench/engine/calibrated-weather.ts#convectiveRainCorrelation` (`:244-251`) returns `exp(-distanceKm / convectiveRainDecayKm)` with decay 8.5 km (`SPATIAL_WEATHER_CORRELATION`:237-241). `src/farmbench/engine/weather.ts` re-exports it (`:12-16`) and imports it into `fieldWeather` (`:23`).
- Daily cell centroid and intensity: `weather.ts#convectiveCellForDay` (`:280-296`) draws x/y in ±10,000 m and intensity from the isolated `weather` stream, so nearby fields sample a common storm centre.
- Per-field `fieldWeather` (`:750-758`) computes distance from the field centroid to the cell, then sets `precipFactor = stratiformShare × residual + convectiveShare × (0.2 + 1.6 × correlation)`. On a convective wet day a field near the cell gets up to ~1.8× regional rain and a distant field ~0.2× — genuine correlated exposure.
- **Finding:** in the promoted `realism_v1` grid, `src/farmbench/engine/spatial/weather-field.ts#cellDelta:127-128` sets `precipFactor = 0.9 + 0.2 × uniform(...)` per cell — an independent jitter with no distance term. `cellWeatherInputs` (`:156-171`) then applies that factor. The grid therefore does **not** reproduce the calibrated distance decay even though the docs cite `cellWeatherInputs` for field weather (`lat.md/weather.md#Field weather`).
- No tool exposes the cell centroid or correlation value; `src/farmbench/tools/registry/quotes.ts:904` uses `convectiveRainCorrelation` only to price a contract quote, not to report rain exposure.

Design intent: `lat.md/weather.md#Field weather` (convective correlation decays as exp(-d/8.5 km)).
