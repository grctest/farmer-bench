# Stage 2 — Memory estimate

## Question

Driving `estimateGridMB` past `DEFAULT_MAX_GRID_MB`, is the projection correct and bounded?

## Intended contract (docs)

`lat.md/spatial-internals.md#Level of detail:27-29` says `estimateGridMB` projects memory from cells and layers against `DEFAULT_MAX_GRID_MB`. `lat.md/design-decisions.md#Resource discipline:49-53` promises "grids have LOD" as a resource bound. `src/farmbench/engine/spatial/parallel/lod.ts#estimateGridMB:37-44` computes `cells × layers × 4B / 1,048,576` with safe-integer validation. `grid-tick.ts#GRID_ESTIMATE_LAYERS:112-119` fixes the layer count at `LAYER_NAMES.length + QUALITY_CHANNELS.length + 3 = 27`.

## What works

- The arithmetic is correct for the model it declares: the probe measured `estimateGridMB(161800,27) = 16.664886 MB`, `estimateGridMB(1e6,27) = 102.997 MB`, `estimateGridMB(1e7,27) = 1029.968 MB` — linear, safe-integer guarded, and `10,000,000` cells genuinely exceeds the 256 MB cap.
- The constant is live: `DEFAULT_MAX_GRID_MB = 256` is consumed at `grid-tick.ts:297` (`ensureFieldGrid`) and `:680` (`applyGridTickToState`); benches consume `estimateGridMB` at `scripts/bench/parallel-bench.ts:301,357,359`.
- It is deterministic and pure — no state, RNG, or wall-clock — so two callers with the same inputs get the same projection.

## What is broken or missing for an AI agent

- **The projection undercounts actual allocation by 2 arrays per cell.** `allocFieldGrid` (`layers.ts:97-129`) allocates 18 `LAYER_NAMES` + 6 `QUALITY_CHANNELS` + `tickWeight` + `tickWeightThermal` + `qDay` = 27 Float32Arrays, but `ensureFieldGrid` adds `thermalUnweighted` and `thermalCount` (`grid-tick.ts:342-343`), i.e. **29 arrays per cell**. The probe summed `byteLength`: `actualAllocatedMB 17.899` vs `estimate 16.665` at 161,800 cells (ratio `1.0741`). A decision that sits just under 256 MB can therefore allocate ~275 MB.
- **No tool exposes the estimate.** `gridMemoryMBForEstimate` (`grid-tick.ts:890-893`) has zero callers in `src/`, `scripts/`, or `tests/` (caller matrix); the agent cannot ask "how many MB would this grid use?" before it acts. `lat.md/design-decisions.md#Resource discipline` describes a bound the agent cannot observe.
- **The bound is not enforced at the coarsest rung** (details in stage 3): a projection above the cap can return `degraded:false`.

## Fix

1. Set `GRID_ESTIMATE_LAYERS = LAYER_NAMES.length + QUALITY_CHANNELS.length + 5` (add the two thermal arrays) or derive it from a single allocation-count constant shared with `allocFieldGrid`, then regenerate the LOD warning's MB figures.
2. Export a read-only `get_grid_memory_estimate` tool from `observabilityToolEntries` that calls `gridMemoryMBForEstimate` with the live field geometry, and wire the helper into `get_lod_status` (stage 1) so the agent can see the projection before allocation.
3. Add a regression test that `estimateGridMB(cells, GRID_ESTIMATE_LAYERS)` equals the summed `byteLength` of every per-cell Float32Array on a freshly allocated `GridFieldEntry`.

## Evidence citations

`src/farmbench/engine/spatial/parallel/lod.ts#estimateGridMB:38-44`, `#DEFAULT_MAX_GRID_MB:34`; `src/farmbench/engine/spatial/grid-tick.ts#GRID_ESTIMATE_LAYERS:118-119`, `#gridMemoryMBForEstimate:891`; `src/farmbench/engine/spatial/layers.ts#allocFieldGrid:97-129`; `src/farmbench/engine/spatial/grid-tick.ts:342-343`; `--seed 1` probes `s09-lod-helpers.json`, `s09-memory-accounting.json`, and `probes/s09-caller-matrix.txt`.
