# Stage 2 — Dirty chunks

A tick must mark the correct 2D grid chunks dirty for each layer.

## What works

`DirtyChunks` (`src/farmbench/engine/spatial/grid.ts`) tracks 2D chunk ids; coverage rasterization (`coverage.ts#rasterizePasses`) and `applyGridTickToState` (`grid-tick.ts:911-919`) mark chunks on work, rain or hail; `updateDirtyChunks` (`:519-669`) writes only dirty cells and bumps the rollup cache (`:665`). Night close clears closed chunks (`:777`).

## What is broken or missing for an AI agent

Dirtiness is layer-agnostic: one bitset is shared by all 18 layers, so a change to any layer marks the same chunk set. This is documented in `lat.md/spatial-internals.md#Delta encoding` and is not itself a codec defect, but it means per-layer dirty lists cannot differ.

## How to fix it

If per-layer dirty tracking is required, store a bitset per layer; otherwise document the shared-bitset semantics explicitly in the grid-status tool description.

## Evidence

[source-verified] `grid-tick.ts:911-919,519-669,748-779`; `grid.ts#DirtyChunks`. [runtime-probed] harness set chunk 0 dirty; `encodeFieldDelta` produced `gridChunks=[0]`, `chunkLens=[4096]`.
