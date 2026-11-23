# Stage 2 — Allocation

## Question

Does grid allocation create a typed array for every name in the layer list, not just moisture?

## Intended contract (docs)

`lat.md/spatial-realism.md#Grid truth` (line 17) states `[[src/farmbench/engine/spatial/layers.ts#allocFieldGrid]]` "allocates storage" for the names in `LAYER_NAMES` / `QUALITY_CHANNELS`. `allocFieldGrid` (`layers.ts:97-129`) loops `LAYER_NAMES` at lines 106–108 and `QUALITY_CHANNELS` at 116–118, creating one `Float32Array` per name plus `tickWeight`, `tickWeightThermal`, and `qDay`.

## What works

- The allocation loop is genuinely data-driven, not moisture-specific: probe A's `allocation-1m` reported `layersAllocated: 18`, `runningDayQAllocated: 6`, `cells: 161800`, `chunks: 52`, `cellM: 1` for the canonical 200×809 m F-001 field.
- `allocFieldGrid` seeds the six scalar soil layers from `AllocSoils` (`layers.ts:109-114`) and `seedSoils` (`layers.ts:137-159`) adds cell-keyed noise to nitrogen and moisture via `uniform(seed, 'grid.soil', …)`, so a seeded field is reproducible chunk-by-chunk.
- `ensureFieldGrid` (`grid-tick.ts:286-349`) applies the LOD decision first, then allocates, marks all chunks dirty, and computes an initial checksum (lines 319–332). The `gridTickEnabled` gate (`grid-tick.ts:217-222`) returns `false` for `standard`, keeping the allocation out of legacy runs.
- `gridMemoryBytes` (`layers.ts:283-291`) counts exactly 27 arrays: 18 layers + 2 weights + 6 running-day channels + `qDay`.

## What is broken or missing for an AI agent

- **Six of the 18 allocated layers are dead buffers.** `qWater`, `qNutrient`, `qThermal`, `qPest`, `qPhysical`, `qManagement` (`layers.ts:49-54`) have **no writer anywhere in `src/`** — a repository-wide grep for `layers.qWater|layers.qNutrient|…` returned no matches outside their declarations. The live accumulators live in the separate `runningDayQ` record (`layers.ts:89`). Probe B's 1460-tick year ended with all six `q*` layers at min=max=mean 0. They are allocated, hashed, snapshotted and counted in the LOD estimate, but never hold data.
- **The 10 remaining non-moisture soil layers are seeded once and never advanced by the tick** (see stage 3); allocation is complete but most of the inventory is inert after allocation.
- **The allocator reallocates instead of reusing at coarsened cellM.** `ensureFieldGrid`'s reuse guard (`grid-tick.ts:312-318`) compares `existing.field.grid.cells` with `estCellsFor(cellM) = floor(base1mCells/(cellM*cellM))`. For F-001 at 10 m that is 1618, but `createGridRef` yields 1620. Probe C saw 12 distinct entry objects in 12 ticks at cellM 10, versus 1 at cellM 1. Allocation therefore happens *every tick* on any LOD-downgraded run.
- No public tool exposes the allocation inventory or the per-layer buffer count; `get_grid_status` shows only geometry and one moisture scalar.

## Fix

1. Remove the six `q*` names from `LAYER_NAMES` (or actually write them), and re-point hash/snapshot code at `runningDayQ`; if kept as compatibility buffers, document them as reserved in `lat.md/spatial-realism.md#Grid truth`.
2. Replace `estCellsFor` (`grid-tick.ts:302-303`) with the real geometry: `createGridRef(fieldId, widthM, lengthM, decision.cellM).cells`, and include `widthM`/`lengthM`/`cellM` in the reuse guard. Add a seed-1 regression test for a 200×809 m field at cellM 10 asserting one entry object over 12 ticks.
3. Add a `get_grid_inventory` read-only tool that returns `LAYER_NAMES`, which ones have live writers, `QUALITY_CHANNELS`, and the resident buffer count per field.

## Evidence citations

`src/farmbench/engine/spatial/layers.ts#allocFieldGrid:97-129`, `#seedSoils:137-159`, `#FieldGrid:83-94`, `#gridMemoryBytes:283-291`; `src/farmbench/engine/spatial/grid-tick.ts#ensureFieldGrid:286-349`, `#gridTickEnabled:217-222`; `src/farmbench/engine/spatial/grid.ts#createGridRef:45-79`; `scripts/unused-exports-baseline.json:161-170`; probes `probe.ts#allocation-1m`, `probe2.ts#year-planted-layers`, `probe3.ts#identity-cellM1/identity-cellM10`.
