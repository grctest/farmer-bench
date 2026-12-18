# Stage 4 — Deterministic addressing

**Question:** check `cellRngIndex`; are per-cell draws stable across chunk layouts and layer uses?

## What works (source-verified)

- `src/farmbench/engine/spatial/grid.ts#cellRngIndex` (:151–160) computes
  `cellOffsetInChunk(grid, cellIndex) * 256 + salt` with `salt` in [0,255]. Because
  `#cellOffsetInChunk` (:125–136) is `(row % 64) * 64 + (col % 64)`, the address depends only on the
  cell's position *within* its 64×64 chunk, not on grid-wide chunk layout or iteration order. Distinct
  salts give distinct counter addresses for different layer uses.
- `#chunkPhase` (:139–144) embeds `grid/<fieldId>/chunk/<chunkId>` as the RNG phase, so draws are keyed by
  `(stream, day, phase, index)` — exactly the `lat.md/simulation.md#Determinism` contract.
- **Live consumer:** `layers.ts#seedSoils` (:201–223) loops chunks in ascending id, cells via
  `cellsOfChunk` (sorted row-major), and salts `cellRngIndex(grid, idx, 0)` with +1 (N noise) and +2
  (moisture noise). The RNG call is `uniform(seed, 'grid.soil', 0, phase, saltBase + N)` — no
  `Math.random`, no global generator state. Chain: `ensureFieldGrid:775` → `seedSoils` →
  `grid#cellRngIndex`/`#chunkPhase`.
- Cross-chunk reductions are sorted: `DirtyChunks#dirtyList` (:251–257) and `hashCells` (:283–343, sorts
  chunk ids when supplied) visit ids in ascending order, so `--workers` count cannot change results. This
  matches `lat.md/spatial-internals.md#Parallel determinism and caching` and
  `lat.md/spatial-realism.md#Parallel determinism and caching`.
- Live checksum: `grid-tick#gridLiveChecksum` (:295+) hashes live bytes from the world store, so a dropped
  zone write or quality close changes it immediately (`lat.md/spatial-realism.md#Grid truth`).

## What is broken / missing for an AI agent

- No functional gap found in the addressing itself. The addresses are engine-internal; the agent sees only
  the resulting checksum via `get_grid_status.liveGrid.liveChecksum`, which is sufficient for comparing
  sessions but not for independently deriving a per-cell address. This is by design
  (`lat.md/tool-plumbing.md` forbids raster dumps).
- Caveat: the salt is bounded to [0,255] and `seedSoils` only uses salts +1/+2; the reserved-kernel seam
  (`lat.md/spatial-realism.md#Grid truth`) uses more layer uses, but it is opt-in
  (`run-config#reservedRasterKernelsEnabled`) and outside this lens.

## How to fix

- None required for correctness. Optionally document in `lat.md/spatial-internals.md#Cell addressing and
  hashing` that the salt is the low byte of the counter and that `cellOffsetInChunk` already bounds it to
  0..4095, so `offset*256+salt` is collision-free.

## Evidence chain

`grid.ts#cellRngIndex`/`#cellOffsetInChunk`/`#chunkPhase`/`#hashCells` → `layers.ts#seedSoils:211–213` →
`grid-tick.ts#ensureFieldGrid:775`. **source-verified**.
