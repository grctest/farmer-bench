# Stage 6 — LOD estimate

## Question

Reconcile the estimate layer count with the actual allocation, noting the documented deliberate divergence.

## Intended contract (docs)

`lat.md/spatial-internals.md#Level of detail` (lines 25–29) says `[[src/farmbench/engine/spatial/parallel/lod.ts#estimateGridMB]]` projects memory from cells and layers against `#DEFAULT_MAX_GRID_MB`, and `#lodBriefingWarning` surfaces downgrades. `grid-tick.ts:112-119` defines `GRID_ESTIMATE_LAYERS = LAYER_NAMES.length + QUALITY_CHANNELS.length + 3` and says bench docs count logical layers differently; the LOD decision at the default 256 MB cap is 1m either way.

## What works

- The arithmetic is correct and matches the real array count. `GRID_ESTIMATE_LAYERS = 18 + 6 + 3 = 27`; probe A printed exactly that. `FieldGrid` (`layers.ts:83-94`) has 18 `layers` + 6 `runningDayQ` + `tickWeight` + `tickWeightThermal` + `qDay` = 27 typed arrays, and `gridMemoryBytes` (`layers.ts:283-291`) counts all 27. `decideLOD` is called with this count at `grid-tick.ts:304-309`.
- The documented "deliberate divergence" is with the **performance harness, not the persisted inventory**: `scripts/bench/tick-bench.ts:21` uses `LAYERS = 3` for synthetic rasters, and `tick-bench --seed 1 --ticks 40` reported `layers: 3`, `rasterMb: 3.7`. The 17-test wiring suite covers the 1m default, a tight-cap 1→10 downgrade with a single `GRID_LOD_DOWNGRADE` notice, and the 21-night p95 ≤ 500 ms budget.
- LOD warnings are visible: `applyGridTickToState` (`grid-tick.ts:703-716`) appends one `GRID_LOD_DOWNGRADE` notice keyed `NOTICE-GRID-LOD-${field.id}`, matching the design decision in `lat.md/design-decisions.md#Resource discipline`.

## What is broken or missing for an AI agent

- **The estimate is right about bytes but wrong about behavior at coarsened LOD.** Probe C found that `ensureFieldGrid`'s reuse check uses `floor(base1mCells / cellM²) = 1618` while `createGridRef` allocates 1620 cells for the 200×809 m field at 10 m. The mismatch reallocates the world every tick and collapses `qDay` to 0 after Night close (stage 3). So the LOD ladder is numerically projected but functionally broken whenever dimensions are not divisible by cellM — exactly the "downgrade" case the docs emphasize.
- **The estimate counts 6 dead buffers as memory.** 27 arrays are real allocations, but 6 of the 18 `LAYER_NAMES` buffers are never written (stage 2). The memory projection therefore budgets for dead data while the live `thermalUnweighted`/`thermalCount` arrays (also real, entry-local) are **not** included in `GRID_ESTIMATE_LAYERS` or `gridMemoryBytes`. The 27-count is coincidentally right (6 dead in, 2 live out) rather than correct by construction.
- `gridMemoryMBForEstimate` (`grid-tick.ts:891-893`) and `enforceLOD` (`parallel/lod.ts:69`) have no production caller (stage 7), so the public LOD helpers an agent might call are test-only.

## Fix

1. Derive the reuse guard from `createGridRef(...).cells` and add a regression asserting entry identity and `qDay` parity across cellM 1/5/10 for a non-divisible field (stage 2).
2. Make the estimate explicit about what it counts: `LAYER_NAMES.length + QUALITY_CHANNELS.length + 3 + 2` (entry-local thermal arrays) minus the dead `q*` buffers once removed; assert the count equals `gridMemoryBytes / 4` divided by cell count in a test.
3. Correct the comment at `grid-tick.ts:112-116` and `lat.md/spatial-internals.md#Level of detail` to state that the divergence is with the 3-layer bench harness, and that the persisted/resident array count is 27; wire `enforceLOD` into `ensureFieldGrid` so the published helper has a live caller.

## Evidence citations

`src/farmbench/engine/spatial/grid-tick.ts#GRID_ESTIMATE_LAYERS:118-119`, `#ensureFieldGrid:286-349`, `#gridMemoryMBForEstimate:890-893`; `src/farmbench/engine/spatial/layers.ts#FieldGrid:83-94`, `#gridMemoryBytes:283-291`; `src/farmbench/engine/spatial/parallel/lod.ts#estimateGridMB`, `#enforceLOD:69`; `scripts/bench/tick-bench.ts:19-22`; `lat.md/spatial-internals.md#Level of detail:25-29`; probes `probe.ts#inventory`, `probe2.ts#tick-bench`, `probe3.ts#identity-cellM1/identity-cellM10`.
