# Stage 6 — Clean-up

Question: are running accumulators and tick weights zeroed after the close so the next day cannot double-count?

## What works

- **source-verified** after writing `qDay`, `closeNightChunks` zeroes every running-day channel (`water`, `nutrient`, `thermal`, `pest`, `physical`, `management`), both tick weights and the thermal arrays (`grid-tick.ts:1398-1412`).
- **source-verified** each chunk's dirty bits are cleared after the close (`:1413-1415`), so the chunk is not closed twice.
- **source-verified** the per-tick local running record is also reset at the start of each cell (`grid-tick.ts:1076-1086`), so no cross-cell leakage.

## Gaps

- The zeroing happens per closed chunk; cells in chunks that stay clean keep whatever was last zeroed, so the invariant "all accumulators zero after Night" holds only for dirty chunks (clean chunks were already zero).
- The restore path copies the arrays; a partial snapshot that omitted them would restore stale weights, but `snapshotFieldGrid` includes them.

## Fix

None.
