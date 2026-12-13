# Stage 6 — Clean-up

Question: are running accumulators and tick weights zeroed after the close so the next day cannot double-count?

## What the source shows

For every cell of every closed chunk, `closeNightChunks` zeroes (`src/farmbench/engine/spatial/grid-tick.ts:1048-1057`):

- all six `runningDayQ` channels (water, nutrient, thermal, pest, physical, management),
- `tickWeight` and `tickWeightThermal`,
- `thermalUnweighted` and `thermalCount`,

and then clears the chunk bit (`grid-tick.ts:1058`). That is complete for cells in dirty chunks.

## The gap: non-cropped Night clears bits without zeroing

When `isCroppedField(field)` is false, the Night branch does `entry.dirty.clearAll()` and records stats, but never zeroes the accumulators (`grid-tick.ts:1243-1260`). Accumulators from the harvest day's M/A/E ticks survive. If the field is replanted (double-crop or a failed stand replant), the next Night close of those chunks blends the old crop's sums and weights into the new `q_day`; the weighted means are then wrong, not just stale.

The same hazard exists at `grid-tick.ts:1266-1272` on M/A/E when a worked order's coverage replaces the dirty set with `clearAll()`: chunks dropped from the set keep their accumulators until Night, and they are closed later only if they become dirty again.

## Verdict

**Partial.** Clean-up is complete on the closed path but skipped when dirty bits are discarded. Fix by zeroing the accumulators for every chunk cleared outside `closeNightChunks` (or by making the clear a helper that also zeroes).
