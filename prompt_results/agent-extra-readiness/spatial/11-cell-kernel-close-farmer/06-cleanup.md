# Stage 6 — Clean-up

After the close, running accumulators, tick weights and thermal fallback arrays are zeroed and dirty bits cleared. `[SOURCE]`

## Source

`grid-tick.ts#closeNightChunks:766-777` sets each of `runningDayQ.water/nutrient/thermal/pest/physical/management` to `0`, both `tickWeight` and `tickWeightThermal` to `0`, `thermalUnweighted` and `thermalCount` to `0`, then `entry.dirty.clear(chunkId)`. This happens inside the same per-chunk loop that writes `entry.field.qDay[cellIndex]` (`:761-765`), so the next day cannot double-count. `[SOURCE]`

Fallow fields take a different branch: `applyGridTickToState:892-893` calls `entry.dirty.clearAll()` without writing `qDay`. `[SOURCE]`

## Verdict

PASS — clean-up is synchronous with the write; `grid-tick-wiring.test.ts` (17 pass / 0 fail) covers the wiring. `[RUNTIME][ARTIFACT]`
