# 06 — LOD estimate

## Question

Reconcile the estimate layer count with actual allocation, noting the documented deliberate divergence.

## Answer

The LOD estimate of **29 cell-sized arrays** matches the actual entry allocation, while the **24 named logical layers/channels** are fewer. The divergence is a counting difference (weights, `qDay` and thermal fallback arrays), not missing layers.

## Source verification

`src/farmbench/engine/spatial/grid-tick.ts#GRID_ESTIMATE_LAYERS` is:

```
LAYER_NAMES.length (18)
+ QUALITY_CHANNELS.length (6)
+ 3   // tickWeight, tickWeightThermal, qDay
+ 2   // entry-local thermalUnweighted, thermalCount
= 29
```

Actual allocation in a `FieldGrid` + `GridFieldEntry`:

| Group | Arrays | Count |
|---|---|---|
| Named SoA layers | `nitrogenKgHa` … `qManagement` | 18 |
| Running-day accumulators | `runningDayQ.water` … `management` | 6 |
| Tick weights / closed quality | `tickWeight`, `tickWeightThermal`, `qDay` | 3 |
| Entry-local thermal fallback | `thermalUnweighted`, `thermalCount` | 2 |
| **Total** | | **29** |

`src/farmbench/engine/spatial/layers.ts#gridMemoryBytes` uses the same 29-array sum. Runtime probe: `4096 cells × 29 × 4 = 475136 bytes`; `gridMemoryMBForEstimate` returned `0.453125` MB. No divergence between estimate and allocation.

The remaining "deliberate divergence" is only the naming/status model: 18 + 6 = 24 named layers/channels (the number the dashboard displays) versus the 29 actual buffers needed for estimates.

## What works

- LOD memory math matches actual allocation.
- `decideLOD` / `enforceLOD` use `GRID_ESTIMATE_LAYERS` before allocation, and the 1 m decision is unaffected at the default 256 MB cap.
- `ensureFieldGrid` reuses an existing entry at the accepted `cellM` rather than reallocating every tick.

## What is broken or missing for an agent

- `get_grid_status.lod` reports `estMB` and `cells`, but not `GRID_ESTIMATE_LAYERS` or the named-layer count, so an agent cannot reconcile the 29 vs 24 distinction from its own tool output.
- `src/farmbench/engine/spatial/layers.ts#resampleFieldGridToCellM` (the LOD resample helper) has no live caller in `engine/` or `scripts/`; `lat.md/spatial-internals.md#Level of detail` already acknowledges this.

## How to fix

- Add `estimateLayers: 29`, `namedLayers: 24`, and `allocatedArrays: 29` to `get_grid_status.lod` (the dashboard `SpatialView` already publishes these).
- Either wire `resampleFieldGridToCellM` into an actual LOD downgrade path or mark it `@intentional-unwired`.
