# Stage 7 — Live callers

Question: do readers use the cached entry point, or do they bypass it and read `qDayRollup`/`zoneMean` directly?

## What the source shows

- `cachedZoneMean` live reader: `get_grid_status` only (`src/farmbench/tools/registry/grid.ts:71-90`), for the `moistureMm` layer.
- `cachedFieldRollup`: no caller outside tests.
- `zoneMean` direct caller: only `cachedZoneMean` itself (`rollup-cache.ts:180`).
- `qDayRollup` direct caller: `closeNightChunks` (`src/farmbench/engine/spatial/grid-tick.ts:1070`) and tests.
- `markRollupDirty` live callers: the tick-end hook (`grid-tick.ts:1354`) and `notifyZoneCommits` (`rollup-cache.ts:226`), itself called from `src/farmbench/engine/scheduler/index.ts:1169`.

## Assessment

The cache is consulted for exactly one diagnostic read (zone moisture) and bypassed for the quality path. `get_field_status` never touches it. The dispatcher status reports its stats (`session-commit.ts:56`) but nothing depends on the cached values for settlement.

## Verdict

**Partial.** Cached readers exist but are telemetry-only; the settlement-relevant aggregates (`qDayRollup`) bypass the cache entirely. A stale memo can only mislead the tool display, never NAV.
