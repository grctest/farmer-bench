# Stage 5 — Field quality

Question: does the changed zone mean flow into the acres-weighted field rollup?

## What the source shows

- Settlement truth does **not** go through the rollup cache. `closeNightChunks` computes `cellsByZone` straight from the `qDay` raster and calls `qDayRollup` (`src/farmbench/engine/spatial/grid-tick.ts:1060-1078`); `qDayRollup` averages cells per zone and weights zone means by acres (`src/farmbench/engine/spatial-nutrients-spray-health.ts:1198-1224`). The result is written to `state.gridQuality.fields[field.id]` (`grid-tick.ts:1226-1232`).
- `fieldRollup`/`cachedFieldRollup` (`src/farmbench/engine/spatial/layers.ts:217-235`; `rollup-cache.ts:190-206`) implement the same acres-weighted mean over cached zone means, but `cachedFieldRollup` has **no caller** outside tests, and `fieldRollup` is only reached through it.
- So a changed zone mean does flow into the field quality stored in state (via the direct `qDayRollup`), but not through the cache path the lens names.

## Verdict

**PASS for field-quality aggregation** (acres-weighted, live, computed from the closed raster). **FAIL for cache involvement:** the memo is bypassed for field quality, so cache coherence cannot affect it.
