# Stage 4 — Deterministic addressing

## Question

Check `cellRngIndex`; are per-cell draws stable across chunk layouts and layer uses?

## Intended contract (docs)

`lat.md/spatial-internals.md#Cell addressing and hashing` (lines 15-17) says each cell draw has a canonical address independent of chunk layout, with a per-layer-use salt so different layers never share a counter address. `lat.md/spatial-realism.md#Grid truth` (line 17) notes per-run worlds keyed by `seed::fieldId`; `lat.md/simulation.md#Determinism` (lines 21-23) requires stream isolation.

## What works

- `src/farmbench/engine/spatial/grid.ts#cellRngIndex:140-149` returns `cellOffsetInChunk(grid, cellIndex) * 256 + salt`, validating `salt ∈ [0,255]`. `cellOffsetInChunk` (`:114-125`) is `(row % 64) * 64 + (col % 64)`, so the address depends on the in-chunk position, not on grid width or chunk id.
- The `--seed 1` probe built two 4-chunk layouts with different widths (`64×256` vs `256×64`) and the same `(row=5,col=3)`: both produced `chunkOfCell:0` and **identical** `cellRngIndex` values (`sameInChunkOffset:true`); salt `0→1` changed the index by exactly 1 (`saltSeparation:1`), confirming the per-draw separation.
- `src/farmbench/engine/spatial/layers.ts#seedSoils:137-159` uses this address with `chunkPhase` (`grid.ts:128-133`, `grid/<fieldId>/chunk/<chunkId>`) and the `grid.soil` stream, so allocation draws are seed-stable and chunk-order independent — the intended contract for the one place that uses it.
- `hashCells` (`grid.ts:274-314`) sorts chunk ids before folding cells, keeping digests worker-count independent.

## What is broken or missing for an AI agent

- **"Per layer-use" is aspirational.** A source-wide search finds `cellRngIndex` used only by `seedSoils` for nitrogen noise (salt base) and moisture noise (salt base+1/+2). The other 16 `LAYER_NAMES` have no per-cell RNG draw at all, so the documented guarantee that "draws for different layers never share a counter address" is only exercised for two layers.
- **`GRID_TICKS_PER_YEAR` is used for nutrient demand, not for RNG addressing.** `grid-tick.ts:468-470` divides seasonal totals by 1460, but per-cell weather draws (`cellDelta`) are addressed by `day`/`phase`, not by a tick counter. The "1460 ticks" and "stable addressing" guarantees are separate seams; neither is surfaced to the agent.
- **No observable per-cell draw identity.** `get_grid_status` exposes only `cellM`, `checksum`, `moistureMm`, and per-zone moisture; an agent cannot verify that a per-cell draw was stable across a re-allocation except by comparing the whole checksum.

## Fix

1. Either wire `cellRngIndex` into each per-cell quality-channel draw (with a named salt per `QualityChannel`/layer) or narrow `lat.md/spatial-internals.md#Cell addressing and hashing` to state that only soil seeding uses it today.
2. Export a tiny read-only `get_cell_sample` tool (fieldId, row, col, layer) that reports the current layer value plus the canonical `chunkPhase`/`cellRngIndex` address, so an agent can verify stable addressing after a replay or LOD change.
3. Keep `hashCells` chunk-sorted and add a `--seed 1` parity assertion to the grid tool surface so an agent can see the same checksum after a chunk-layout change.

## Evidence citations

`src/farmbench/engine/spatial/grid.ts#cellOffsetInChunk:113-125`, `#chunkPhase:127-133`, `#cellRngIndex:135-149`, `#hashCells:264-314`; `src/farmbench/engine/spatial/layers.ts#seedSoils:131-159`; `src/farmbench/engine/spatial/grid-tick.ts:460-477`; `--seed 1` probe fields `addressing`, `geometry`, `snapshotEvidence.sample.checksum`.
