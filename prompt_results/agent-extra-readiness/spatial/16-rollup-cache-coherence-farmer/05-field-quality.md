# Stage 5 — Field quality

The changed zone mean must flow into the acres-weighted field rollup.

## What works

Night close calls `qDayRollup({cellsByZone, zoneAcres})` (`grid-tick.ts:788`; implementation `spatial-nutrients-spray-health.ts#qDayRollup`), which averages cells per zone then weights by acres, defaulting empty inputs to 1 (`lat.md/spatial-internals.md:61`). The result is written into `qualityFields[field.id]` (`:871-877`).

## What is broken or missing for an AI agent

`cachedFieldRollup` (`rollup-cache.ts:163-180`) is the cached acres-weighted path but has no live caller; the settled field value comes from `qDayRollup` directly. The two are numerically independent implementations of the same contract.

## How to fix it

Route the read path (`get_grid_status`/`get_field_status`) through `cachedFieldRollup` so the published cached rollup has a live caller and field quality is recomputed from cached zone means.

## Evidence

[source-verified] `grid-tick.ts:779-799`; `rollup-cache.ts:163-180`; `spatial-nutrients-spray-health.ts#qDayRollup`. [runtime-probed] `bun test tests/unit/parallel-rollup-cache.test.ts` 6/6 pass.
