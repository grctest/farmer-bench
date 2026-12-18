# Stage 2 — Allocation

**Question:** does grid allocation create a typed array for every name in the layer list,
not just moisture?

## Contract (docs)

- `lat.md/spatial-realism.md#Grid truth` (line 21): `LAYER_NAMES` and `QUALITY_CHANNELS`
  name the tracked fields; `allocFieldGrid` allocates storage.
- `lat.md/spatial-internals.md#Grid IO` (line 75): `GridSnapshot` holds every raster from
  `LAYER_NAMES`, both weight arrays, six `runningDayQ` accumulators and `qDay`.
- `lat.md/spatial-internals.md#Level of detail` (line 41): `GRID_ESTIMATE_LAYERS` is the
  pre-allocation estimate count, distinct from the persisted inventory.

## What works (source-verified)

`src/farmbench/engine/spatial/layers.ts#allocFieldGrid` (161–193):

```ts
for (const name of LAYER_NAMES) layers[name] = new Float32Array(grid.cells);   // 18
for (const channel of QUALITY_CHANNELS) runningDayQ[channel] = new Float32Array(grid.cells); // 6
tickWeight / tickWeightThermal / qDay  // 3 more cell arrays
```

- Every one of the 18 `LAYER_NAMES` gets its own `Float32Array`; no name is skipped and no
  aggregate "moisture-only" buffer substitutes for the list.
- The six quality accumulators are separate arrays, not a scalar. `qDay` is filled with
  neutral 1 (line 189). `fieldCapacityMm`/`wiltingPointMm` scalars are stored beside them.
- `seedSoils` (201–223) draws per-cell noise on `grid.soil` using `cellRngIndex` salts
  (+1 nitrogen, +2 moisture) so iteration order cannot change the stream — the canonical
  address contract in `spatial-internals.md#Cell addressing and hashing:21–23`.
- Every named layer is reachable through `readCell` (226–238) and `gridMemoryBytes`
  (419–430); `resampleFieldGridToCellM` (344–413) also averages all arrays when invoked.

**Live-caller chain:**
`facade.createRun` / `applyGridTickToState` → `ensureFieldGrid`
(`grid-tick.ts#ensureFieldGrid:729–801`, calls `allocFieldGrid` at 768) →
`allocFieldGrid` (`layers.ts:161`). For snapshots:
`io.ts#restoreGrid:134` → `allocFieldGrid`. For tests only:
`resampleFieldGridToCellM` has no production caller (see stage 7).

## What is broken or missing

None for the allocation stage itself. Two adjacent caveats are recorded elsewhere:

- 8 of the 18 allocated arrays stay at their allocation seed value in a default run
  (see stage 3 / finding H2). Allocation is correct; advancement is not.
- The estimate count (29) is a memory projection, not the allocation list; see stage 6.

## How to fix

No change required for `allocFieldGrid`. If H2 is fixed by removing dormant rasters,
keep `LAYER_NAMES` as the single authoritative list so allocation, hashing, snapshot and
tool inventory stay in lockstep; do not special-case a moisture buffer.

## Evidence

source-verified; static file/symbol chain only. No runtime probe.
