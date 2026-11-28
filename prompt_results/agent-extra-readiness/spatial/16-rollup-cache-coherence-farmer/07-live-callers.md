# Stage 7 — Live callers

Readers should use the cached entry point, not bypass it with raw `zoneMean`/`qDayRollup`.

## What works

Live cached reader: `get_grid_status` → `cachedZoneMean` (`grid.ts:60`). Invalidators: `updateDirtyChunks` → `markRollupDirty` (`grid-tick.ts:665`) and `scheduler/index.ts:1012` → `notifyZoneCommits`. Telemetry: `sessionSpatialTelemetry` → `rollupCacheStats`/`liveRollupCacheStats` (`session-commit.ts:51-57`). Settlement: `closeNightChunks` → `qDayRollup` → `gridQualityFactorFor` → `crop-completion`.

## What is broken or missing for an AI agent

`cachedFieldRollup` has no caller. The prompt cites `dispatcher.ts#rollupCacheStats`, but the symbol lives in `session-commit.ts:51` and is re-exported into dispatcher telemetry via `sessionSpatialTelemetry`.

## How to fix it

Wire `cachedFieldRollup` into the read path and correct the citation in the design doc/prompt; no change to `markRollupDirty` itself is needed.

## Evidence

[source-verified] repo-wide grep of `src/` for each symbol; caller chains listed above.
