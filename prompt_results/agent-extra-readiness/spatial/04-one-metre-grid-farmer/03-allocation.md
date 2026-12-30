# 03 — Allocation

**Question:** drive `allocFieldGrid`; are rasters really allocated per layer, or
only described as a no-op helper?

## Source

- `src/farmbench/engine/spatial/layers.ts#LAYER_NAMES` (line 35) names 18 SoA
  layers: N/P/K, pH, OM, moisture, compaction, emergence, GDD, spray deposit,
  weed seedbank, damage, and six `q*` channels. `allocFieldGrid` (line 161)
  creates one `Float32Array(grid.cells)` per name, fills the scalar soil layers,
  allocates `runningDayQ`, `tickWeight`, `tickWeightThermal` and a `qDay` of 1.
- `allocFieldGrid` live callers (non-test):
  - `src/farmbench/engine/spatial/grid-tick.ts#ensureFieldGrid` (line 774) —
    called from `applyGridTickToState` → `createAgronomySystem` →
    `runTick` (the live tick).
  - `src/farmbench/engine/spatial/io.ts#restoreGrid` (line 134) — restore path
    used by `src/farmbench/persistence/grid-snapshots.ts`.
- Allocation is **deferred to the first grid tick**, not scenario build:
  `attachRealismZonesToField` stores only the `gridRef` (comment on
  `buildGridRefForField`: "Ref only — no raster allocation (deferred to §B tick wiring)").
- `ensureFieldGrid` seeds the grid via `seedSoils` (`grid.soil` stream,
  cell-keyed) and marks all chunks dirty at allocation.

## Runtime evidence (`--seed 1`)

From `probes/probe-02-allocation-tick.seed1.out`:

| Check | Value |
|---|---|
| grid entry before first tick | `false` |
| grid entry after one day | `true` |
| layers allocated | 18 |
| cells per layer | 161,800 |
| chunks | 52 |
| layer bytes (all 18 layers) | 11,649,600 (≈11.1 MiB) |
| `get_grid_status.liveGrid.lod.estMB` | 17.9 MB (whole entry incl. weights/accumulators) |

So `allocFieldGrid` is a real allocator, not a helper. It is invoked once per
field on the first grid tick and the rasters persist in the run-scoped
`GridWorld` (never process globals).

## Verdict

**Pass.** Rasters are really allocated per layer on the first live tick, with
18 layers × 161,800 cells and seeded per-cell soil noise. Note the allocation
is not on scenario build (matching the doc's "deferred to §B tick wiring"), so
an agent that inspects the grid before the first phase sees geometry only.
