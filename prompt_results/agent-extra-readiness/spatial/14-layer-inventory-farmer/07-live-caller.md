# Stage 7 — Live caller

Question: are any layers declared but never advanced or read?

## What works

- **source-verified** `LAYER_NAMES` is the allocation list with live callers (`allocFieldGrid` from `grid-tick.ts:709`/`io.ts:134`; `hashCells` from `grid-tick.ts:714,753` and `io.ts:110`; snapshot from `io.ts`).
- **source-verified** `QUALITY_CHANNELS` is consumed by `allocFieldGrid`, `snapshotGrid`, `restoreGrid`, the running-day accumulators and `qDayRollup`'s input.
- **source-verified** the reserved-kernel gate is read from run config at the live tick (`reservedRasterKernelsEnabled` → `grid-tick.ts:1511`).

## Gaps

- **`qWater`..`qManagement` and `emergence01`/`weedSeedbank01` have no live writer in a default run:** the only writer is `reserved-kernels.ts#advanceReservedKernels` behind `enableReservedRasterKernels`, and nothing on the public tool surface sets that flag (`run-config.ts:30,244-246,299-301`). They are allocated, hashed and persisted but stay at their seeded values forever in normal play.
- The q* rasters are also never read by settlement (settlement uses the running accumulators, then qDay).

## Fix

- Either enable the reserved kernels by default (they are documented as pure and deterministic) or drop the dormant rasters from the inventory; either way the observation should say which layers are live.
