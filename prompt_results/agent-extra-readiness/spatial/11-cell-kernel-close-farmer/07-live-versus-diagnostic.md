# Stage 7 — Live versus diagnostic

Question: confirm settlement reads the live `q_day` raster, not the diagnostic recomputed from stale tick samples.

## What the source shows

- **Diagnostic:** `qDayForCell` (`src/farmbench/engine/spatial-nutrients-spray-health.ts:1164`) has **no caller anywhere in `src/` or `scripts/`** (only tests import it: `tests/unit/engine/p1-spatial-realism.test.ts:51`, `tests/unit/engine/spatial-nutrients-spray-health.test.ts:34`). Its doc says "Closed at Night only by the caller; tick samples are diagnostics", but no caller exists. It also defaults to equal `1/6` weights instead of `DEFAULT_SENSITIVITIES`.
- **Live:** `closeDayCell` is called from `closeNightChunks` (`src/farmbench/engine/spatial/grid-tick.ts:1043-1047`), writing `entry.field.qDay`. `closeNightChunks` rolls those cells into zone means with `qDayRollup` (`grid-tick.ts:1060-1078`), and `applyGridTickToState` stores the rollup in `state.gridQuality.fields[field.id]` (`grid-tick.ts:1226-1232`).
- **Settlement readers:** `gridQualityFactorFor` (`grid-tick.ts:232-245`) reads `state.gridQuality` and is called only from `src/farmbench/engine/crop-completion-harvest.ts:427`, `src/farmbench/engine/crop-completion.ts:1412` and `src/farmbench/engine/observe-views.ts:2406` (explain block). Zoned settlement (`crop-zone-commit.ts#applyZoneDECommit` → `settleZonedHarvest`/`harvestZone`) never calls it.

So settlement on the realism path does **not** read the diagnostic, but it also does not read the live close: the `q_day` raster only reaches whole-field settlement and the explain view.

## Secondary observability gap

`get_grid_status`'s `lod.fieldQDay`/`qDayByZone` come from `lastGridTickStats()` without a world argument (`src/farmbench/tools/registry/grid.ts`), so they read the module-global `lastStats` (`grid-tick.ts:287-291`) rather than `context.gridWorld.lastStats`. In a multi-session server the stats for `F-001` can come from another run.

## Verdict

**FAIL for "live versus diagnostic" as a settlement lens.** The diagnostic is dead (good: settlement doesn't read it), but the live raster is not read by zoned settlement either, and the agent-facing stats can be cross-session.
