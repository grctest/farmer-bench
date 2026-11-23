# Stage 3 — Night close

## Question

Trace a real `end_phase`: does the kernel write `q_day` for every dirty cropped cell exactly once?

## Intended contract (docs)

`lat.md/spatial-internals.md#Cell kernels` (line 11) says `closeDayCell` closes the day at Night only. `lat.md/simulation.md#Phase clock` (lines 7–11) fixes Night as the non-interactive settlement phase, and `lat.md/simulation.md#Tick ordering` (lines 15–17) says one canonical choke point runs every phase in order. `lat.md/spatial-realism.md#Parallel determinism and caching` (lines 19–23) says the sharded Night close must match the single-threaded reference. `lat.md/spatial-internals.md#Shards and reference close` (lines 19–23) names `referenceNightClose` as that single-threaded truth.

## What works

- There is a real live chain, not a published orphan: `src/farmbench/engine/agronomy.ts#createAgronomySystem` tail (`1273-1277`) → `grid-tick.ts#applyGridTickToState:673` → Night branch (`725-750`) → `closeNightChunks:541` → `closeDayCell` (`kernels.ts:270`) at `grid-tick.ts:625`. `closeDayCell` has exactly one production caller, and `closeNightChunks` exactly one (`applyGridTickToState:727`).
- Dirty discipline is real: `closeNightChunks` iterates `entry.dirty.dirtyList()` (`555`), writes each dirty cell's `qDay`, then calls `entry.dirty.clear(chunkId)` (`641`). Probe C's staged-crop night closed 2 chunks and left `dirtyCount: 0`; probe E (cellM 1) closed 52 chunks.
- `lastNightClosed` is written on the close path (`732-735`), and the unit suite proves clean chunks are skipped and dirty chunks equal a full close (`grid-tick-wiring.test.ts:309-358`): **17 pass / 0 fail**.

## What is broken or missing for an AI agent

- **The seed-1 opening never reaches the close.** `isCroppedField` (`grid-tick.ts:370-373`) requires `field.cropStand !== undefined && stage !== 'failed'`. Probe A's `realism_v1` opening has `cropStand: false`, one zone with no crop stand; at Night the field takes the fallow branch (`751-767`), `dirtyClosed: 0`, `qDayByZone: {}`, `fieldQDay: 1`, `lastNightClosed: null`.
- **Zoned plantings remain fallow to the kernel.** Public `plant_field` with `zoneId` fills zone stands, not `field.cropStand`, so `isCroppedField` still returns false. Over a full seed-1 season only **16/365** nights had a nonzero close (probe F); after the stand failed, all remaining nights were fallow.
- **When the close does run at the default cellM 10, it writes a wrong value.** Probe C (staged crop, cellM 10) observed `qDayByZone {Z-01:0}`, `fieldQDay 0`, every `qDay` cell 0, because the per-tick reallocation (finding F1) hands the kernel empty accumulators. `closeDayCell` then receives `plainW = 1e-9` and zero channel sums and returns 0 — finite, but not a product of quality.
- The agent has no way to see any of this: `get_grid_status` exposes neither the close count nor `lastNightClosed` (finding F4).

## Fix

1. Change `isCroppedField` (`src/farmbench/engine/spatial/grid-tick.ts:370-373`) to also treat a field with any live zone stand as cropped, and pass those zone stands' quality into the close. Add a seed-1 dispatcher test asserting that after a zoned `plant_field` the next Night sets `lastNightClosed` and a non-empty `qDayByZone`.
2. Apply the `ensureFieldGrid` geometry fix (F1) so accumulators survive to Night; add an assertion in `closeNightChunks` that `weight.plain > 0` per cell before closing and record a visible fallback warning instead of silently emitting 0.
3. Surface the close in `get_grid_status` (F4) with `dirtyClosed`, `lastNightClosed`, `qDayByZone` and `fieldQDay`.

## Evidence citations

`src/farmbench/engine/agronomy.ts#createAgronomySystem:1273-1277`; `src/farmbench/engine/spatial/grid-tick.ts#isCroppedField:370-373`, `#applyGridTickToState:673-828` (Night branch `725-769`), `#closeNightChunks:541-664` (write `625`, zero `630-639`, clear dirty `641`); `src/farmbench/engine/spatial/kernels.ts#closeDayCell:270-302`; `tests/unit/engine/grid-tick-wiring.test.ts:309-378`; `--seed 1` probe A `chronicle[2]`; probe C `chronicle[3]`; probe F `nightCount: 365`, `nightsWithNonzeroClose: 16`.
