# 6 — Clean-up

After the close, running accumulators and tick weights are zeroed and the chunk's dirty bit is cleared.

- `[SOURCE]` `src/farmbench/engine/spatial/grid-tick.ts#closeNightChunks:766-777` zeroes all six `runningDayQ` channels, `tickWeight`, `tickWeightThermal`, `thermalUnweighted`, `thermalCount` for every closed cell, then calls `entry.dirty.clear(chunkId)` once per chunk. The next day's `updateDirtyChunks` re-accumulates into clean arrays, so no double-count is possible.
- `[SOURCE]` `updateDirtyChunks:630-632` also resets the per-cell scratch `running`/`weight` objects before each cell's accumulation. `restoreFieldGrid:1098-1125` restores thermal arrays and reuses `lastNightClosed` so a resumed run neither re-warns nor re-closes the same day.
- `[PROBE]` No direct post-close accumulator values were read in this audit (source-verified). `bun test tests/unit/engine/grid-tick-wiring.test.ts` passed 17/17 and covers Night close wiring.

**Works:** clean-up is explicit and complete at the source level. **Broken for an agent:** there is no observable "post-close accumulator is zero" evidence in tools; a resumed run's `lastNightClosed` is also invisible. **Fix:** expose `dirtyClosed`, `lastNightClosed`, and a `zeroedAccumulators:boolean` check via `get_grid_status` / observation.
