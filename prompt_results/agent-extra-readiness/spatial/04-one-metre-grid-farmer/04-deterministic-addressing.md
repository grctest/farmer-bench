# Stage 4 — Deterministic addressing

Question: is `cellRngIndex` stable across chunk layouts and layer uses?

## Source-verified addressing

`src/farmbench/engine/spatial/grid.ts#cellOffsetInChunk:131-142` maps a linear cell index to `(row % 64) * 64 + (col % 64)`; `#cellRngIndex:157-166` returns `offset * 256 + salt` with `salt ∈ [0,255]`. `#chunkPhase:145-150` embeds `grid/<fieldId>/chunk/<chunkId>`. Every draw is `uniform(seed, stream, day, phase, index)` (`core/rng.ts`), so a cell's address depends on field id, cell index, chunk id and purpose salt — not on worker count or iteration order.

Consumers: `layers.ts#seedSoils:147-149` uses salts 1/2; `weather-field.ts#cellDelta:124` uses salt 10; `hashCells` folds chunk-ordered cells with the same layout.

## Runtime probe [runtime-probed]

`pure.ts`: for cell 123 on the 1 m grid, `cellRngIndex(grid, 123, 0) = 15104`, with salt 10 → `15114` (a +10 purpose offset, same base address). `chunkOfCell(grid, 123) = 1`.

## Verdict

**Works.** Per-cell draws are stable across layer uses (distinct salts) and chunk layouts (index derived from absolute row/col modulo 64). This matches `lat.md/spatial-internals.md#Cell addressing and hashing`.

## Fix

No change. Add a test asserting identical `cellRngIndex` for a cell regardless of the order in which chunks are visited.
