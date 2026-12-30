# Stage 6 — Clean-up

**Question:** are running accumulators and tick weights zeroed after the close so the next day cannot double-count?

## What the code does (source-verified)

- In `closeNightChunks` (`src/farmbench/engine/spatial/grid-tick.ts:1333`), per sampled cell after the write:
  - `runningDayQ.{water,nutrient,thermal,pest,physical,management}[cellIndex] = 0` (`grid-tick.ts:1467-1473`);
  - `tickWeight[cellIndex] = 0`, `tickWeightThermal[cellIndex] = 0` (`1474-1475`);
  - `thermalUnweighted[cellIndex] = 0`, `thermalCount[cellIndex] = 0` (`1476-1477`);
  - `entry.dirty.clear(chunkId)` (`1478`) after the chunk;
  - `entry.waterEtMm = 0`, `entry.waterPrecipMm = 0` at the end of the close (`1511-1512`).
- Fallow branch (`grid-tick.ts:1752+`): fills every `runningDayQ` channel with 0, fills `tickWeight`/`tickWeightThermal`/`thermalUnweighted`/`thermalCount` with 0, resets ET/precip and calls `entry.dirty.clearAll()`.
- Cells skipped for having no samples (`1439`) already have zero accumulators and weights; the chunk dirty bit is cleared anyway.

## Runtime evidence

- Probe P2: after the live Night close, `dirtyAfterClose = 0`, `tickWeightsAfterCloseMax = 0`, `runningAfterCloseMax = 0` (and the thermal arrays were cleared by the same block).
- Probe P4: `§B/B2 Night close: dirty chunks only` and `fallow fields skip the close and age out dirty bits` both pass.
- Probe P3 (`--seed 1`, fallow day 1): after the cascaded Night tick, `dirtyClosed = 0` and the stats show the fallow branch cleared the dirty bits (no chunk was left dirty).

## Status

- Evidence class: `source-verified` + `runtime-probed`.
- **Works:** the running accumulators, tick weights and unweighted thermal fallback arrays are zeroed and the dirty bits cleared after the close, so the next day cannot double-count.
- **Caveat:** zone-commit chunks that arrive on the same Night are re-marked dirty *after* the close (`grid-tick.ts:1794-1798`) so the next day's kernels see the committed values; that is deliberate, not a leak.
