# Stage 3 — Night close

Question: tracing a real `end_phase`, does the kernel write `q_day` for every dirty cropped cell exactly once?

## What works

- **source-verified** on a Night tick `applyGridTickToState` drains zone-commit deltas (with `markDirty: false`), then for a cropped field calls `closeNightChunks` (`grid-tick.ts:1584-1600`), stamps `lastNightClosed`, refreshes the checksum when cells closed, and records the quality/field stats.
- **source-verified** `closeNightChunks` (`grid-tick.ts:1268-1450`) iterates each dirty chunk once, computes `qDay = closeDayCell(...)`, writes `entry.field.qDay[cellIndex]`, and zeroes the running accumulators and weights for every visited cell.
- **source-verified** the Night close is the only writer of the qDay raster at Night, and dirty chunks are cleared (`entry.dirty.clear(chunkId)`), so the next close cannot revisit the same cells until they are dirtied again.
- **source-verified** an uncropped field clears all dirty bits without closing (`:1604-1610`).

## Gaps

- `lastNightClosed` is stamped even when `closed === 0` (no dirty cells), which is honest but makes "closed" ambiguous in status.
- A cell dirtied but never accumulated would close to 0 through the `plainW = 1e-9` division; the Night zone-delta path deliberately avoids marking dirty for that reason (`:1586-1592`), but any other dirty-without-work producer would zero quality.

## Fix

- Record `closed` cells with `lastNightClosed` and guard `qualityChannelMean` to return 1 when `plainW` is effectively zero.
