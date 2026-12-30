# 04 — Raster independence

## Question

Mutate session A's moisture; does session B's raster and checksum stay
byte-identical?

## Design docs

- `lat.md/spatial-realism.md#Grid truth` — rasters live in the run-scoped
  world, never canonical farm state; `gridLiveChecksum` hashes live bytes so a
  dropped write is visible.
- `lat.md/spatial-realism.md#Parallel determinism and caching` — cache entries
  never alter engine math or hashes.

## Source trace

- `gridLiveChecksum(world)` (`grid-tick.ts:301–327`) selects the passed world's
  store (or the global fallback) and hashes every live raster/accumulator.
- `get_grid_status` passes `gridContext.gridWorld` into `gridLiveChecksum`
  (`grid.ts:191–193`), so the agent-visible checksum is world-scoped.
- `stateHash` does not include grid rasters because `lat.md` requires raster
  truth to stay out of canonical state; `gridQuality` is the only canonical
  seam and it is settled from the world.

## Probe (seed 1)

Two sessions ticked identically four phases, then session A's
`moistureMm[0]` was incremented by `10` directly in A's world:

```text
checksumA0: c0730ab2
checksumB0: c0730ab2          (same seed, same opening world — expected)
after A mutation:
checksumAChanged: true
checksumBUnchanged: true
stateHashAUnchanged: true
stateHashBUnchanged: true
```

A's own live checksum changed immediately; B's live checksum and both canonical
state hashes remained byte-identical. A subsequent session-A `get_grid_status`
matched A's world checksum while B's matched B's.

## What works

- Direct raster mutation in one world does not touch another world's bytes or
  checksum.
- World-scoped `queueZoneCommitDelta(..., world)` changes only that world
  (disposal probe: A's scoped delta changed A's checksum; B stayed
  `b657016d` until B's own tick).
- Canonical state hashes remain unaffected by raster-only writes, as the design
  intends.

## What is broken or missing

- **F-01 (High):** the live zone-commit path queues without a world and the
  drain includes the global map, so a committed zone delta can be applied to
  the wrong session's raster (probe 2: E's mean N rose by `50` from an
  unscoped delta while D stayed unchanged).
- **F-02 (Medium):** `get_grid_status` can pair a world-scoped `checksum`
  with a different session's global `lastStats` in `lod.*` fields; the
  checksum itself is correct, but the row is internally inconsistent.

## Fix

- Scope all zone-commit deltas to the session world and make
  `drainZoneCommitDeltas` ignore the global map when a world is supplied
  (F-01).
- Read tick stats from the session world in `get_grid_status` (F-02).
