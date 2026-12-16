# Stage 3 — Allocation

Question: are rasters really allocated per layer, or is `allocFieldGrid` only a no-op helper?

## What works

- **source-verified** `spatial/layers.ts#allocFieldGrid` (:161-215) allocates the 18 SoA float
  layers, the weight arrays, six running-day quality accumulators, `qDay` (filled 1) and the
  dirty bits, plus soil bounds.
- **source-verified** it has live callers: `spatial/grid-tick.ts:709` in the grid world entry
  creation path and `spatial/io.ts:134` in snapshot restore - both reached from the agronomy
  tick and run restore, not just tests.
- **source-verified** `gridEntryFor`/`createGridWorld` own the world per `seed::fieldId`
  (`spatial-realism.md#Grid truth`), so allocation is per run and per field.

## Gaps

- Allocation is lazy: a field entry is created on the first grid tick, not at scenario build, so
  a zero-work year may allocate nothing (correct but means "allocated on scenario build" is false).

## Fix

- None required; document lazy allocation in `lat.md/spatial-realism.md#Grid truth`.
