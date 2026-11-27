# Stage 6 — Cell addressing

## Question

Do strip row/column ranges index the correct `row * cols + col` cells, and does the layer hash cover them at a Night commit?

## Intended contract (docs)

`lat.md/spatial-internals.md#Cell addressing and hashing` (lines 13–17) states each cell draw has a canonical address independent of chunk layout and that `hashCells` folds chunk-ordered cells into a parity digest. `lat.md/spatial-realism.md#Grid truth` (lines 15–17) names `createGridRef`, `CHUNK_CELLS`, and `applyGridTickToState`. `lat.md/provenance-integrity.md#Canonical hashing` says anything reaching a hash has fixed order.

## What works

- The strip walk is correct: `closeNightChunks` iterates `startRow..startRow+rows` and `startCol..startCol+cols` and pushes `row * entry.field.grid.cols + col` (`grid-tick.ts:571-583`). `zoneMean` uses the same row-major address with bounds checks (`layers.ts:193-204`). `sp12-strips.ts` confirmed all 10,000 derived indices in range, zero overlap.
- `hashCells` (`grid.ts:274-314`) is genuinely chunk-ordered (lines 279–284, 305–312), uses a hoisted `DataView` per layer, and is deterministic across shardings (`tests/unit/engine/grid-tick-wiring.test.ts:449-510`).

## What is broken or missing for an AI agent

- **The Night commit hash excludes the strip/zone raster.** `refreshChecksum` (`grid-tick.ts:361-368`) calls `hashCells(grid, LAYER_NAMES.map(...))`, and `LAYER_NAMES` (`layers.ts:36-55`) contains 18 allocation layers — `moistureMm`, N/P/K, the six `q*` channels — but **not `qDay`**. At Night close, `closeNightChunks` writes `entry.field.qDay` (line 625) and then `applyGridTickToState:736` calls `refreshChecksum`; the per-zone `qDay` raster is therefore never added to the digest.
- Probe `sp12-night.ts` mutated `qDay[0]` from 1 to 0.25 after a Night close: `snapshotFieldGrid` checksum stayed `a45d8d6c` before and after (`checksumChangedByQDayMutation: false`). The one `hashCells(field.grid, [field.qDay])` call in the codebase is `src/farmbench/engine/spatial/io.ts#benchNightClose:209`, which has **no caller** in `src/`, tests, or scripts. So the documented q-day parity digest is only reachable from a dead bench helper.
- Because zone means are computed from `qDay` (`closeNightChunks:643-652`) but the digest omits it, a strip-geometry change can alter zone quality without altering the archive checksum — the exact contrary of `lat.md/provenance-integrity.md#Canonical hashing`.

## Fix

1. Include `entry.field.qDay` in `refreshChecksum` and in `snapshotGrid`/`restoreGrid` hashing (`io.ts:71-73, 122-124`) so the strip-indexed raster is bound to the Night commit and snapshot checksum.
2. Either wire `benchNightClose` into a real verification path or delete it and update `lat.md/spatial-internals.md#Cell addressing and hashing` to stop implying q-day hashing on the tick path.
3. Add a test that mutating one `qDay` cell changes the Night checksum and fails `restoreFieldGrid`, mirroring the existing moisture-tamper test at `grid-tick-wiring.test.ts:380-414`.

## Evidence citations

`src/farmbench/engine/spatial/grid-tick.ts#closeNightChunks:571-583,625,643-652` and `#refreshChecksum:361-368`; `src/farmbench/engine/spatial/grid.ts#hashCells:274-314`; `src/farmbench/engine/spatial/layers.ts#LAYER_NAMES:36-55`, `#zoneMean:193-204`; `src/farmbench/engine/spatial/io.ts#benchNightClose:209`; probe `sp12-night.out` (`qDayHashProbe`).
