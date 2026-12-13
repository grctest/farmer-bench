# Stage 4 — Deterministic addressing

Question: check `cellRngIndex`; are per-cell draws stable across chunk layouts and layer uses?

## Source evidence

`cellRngIndex(grid, cellIndex, salt)` (`src/farmbench/engine/spatial/grid.ts:158`) computes:

1. `chunkOfCell(grid, cellIndex)` → row/col of the 64×64 chunk,
2. `cellOffsetInChunk(grid, cellIndex)` → `(row % 64) * 64 + (col % 64)` (`grid.ts:142`),
3. `offset * 256 + salt`, with salt in 0..255.

`chunkPhase(grid, chunkId)` embeds `grid/<fieldId>/chunk/<chunkId>` as the RNG phase (`lat.md/spatial-internals.md#Cell addressing and hashing`).

Because the address is derived from the cell's absolute row/col (not from iteration order or shard boundaries), the same cell gets the same address regardless of which worker or chunk iteration reaches it. The salt separates layer uses. `seedSoils` (`layers.ts:135-171`) uses this for soil noise, and `cellDelta` uses salt 10 for weather.

## What is missing

- Nothing structural. The salt is limited to 0..255 (`offset * 256 + salt`), so more than 256 layer uses would collide; current use is far below that.

## Assessment

Addressing is stable by construction: deterministic integer math over frozen geometry. Correct by inspection; not probed.

Runtime behavior: **not re-probed**.
