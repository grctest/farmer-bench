# Stage 5 — Zero-GDD fallback

Question: on a frozen March day with no GDD, does `q_day` stay finite via the unweighted thermal sum/count instead of collapsing to zero?

## What works

- **source-verified** `accumulateQualityTick` adds `thermalQuality * gddTick` to the weighted thermal sum and always adds `thermalQuality` to `thermalUnweighted` plus one `thermalCount` (`kernels.ts:214-226`).
- **source-verified** `qualityChannelMean` for `thermal` divides by the thermal weight when it is > 1e-9, otherwise by `thermalCount` from the unweighted sum (`kernels.ts:234-248`), so a zero-GDD day yields the mean thermal quality, not 0.
- **source-verified** `thermalFallbackUsed` (`:251-253`) reports the fallback and the close records `thermalFallbackCells` in its receipt (`grid-tick.ts:1390-1396`).
- **source-verified** the unweighted thermal arrays survive snapshot/restore (`grid-tick.ts` snapshot fields; `lat.md/spatial-realism.md#Grid snapshots`).

## Gaps

- A day with zero GDD but also zero accumulated ticks would return thermal 0 (no count); that cannot happen for dirty cells because every processed cell increments the count.

## Fix

None.
