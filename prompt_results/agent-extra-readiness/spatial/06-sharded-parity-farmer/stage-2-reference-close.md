# Stage 2 — Reference close

Question: capture `nightCloseSync` output and its `hashF32` fingerprint on a synthetic input.

## Source evidence

`nightCloseSync` (`src/farmbench/engine/spatial/parallel/pool.ts:47-58`) returns:

```
{ value: referenceNightClose(rasters, layers, herd, cellsPerField), workers: 0, fallback: true }
```

`referenceNightClose` (`src/farmbench/engine/spatial/parallel/kernels.ts:60-76`):

- Grid: for each raster, sum over the whole length with `gridShardSum` (stride `layers`, weights 0.5/0.3/0.2 on consecutive lanes), then divide by `cellsPerField × fields`.
- Herd: sum every weight, divide by `herd.length`, then by 1000.
- Adds grid and herd terms.

`hashF32` (`kernels.ts:82-93`) is FNV-1a over the exact little-endian float64 bytes of each value, returned as 8 hex chars. It is the deterministic fingerprint used by the harness.

The synthetic input (`validity/performance.ts#syntheticNightCloseInput`) is 1,024 cells of `((index % 17) + 1) / 17`, `layers: 1`, a 128-head herd `300 + (index % 50)`, `cellsPerField = 1024`, one field, herd id `herd-0`.

## What is missing

- With `layers: 1` the multi-layer stride in `gridShardSum` is not exercised (see stage 4 and the findings).
- No committed expected digest is shown in this folder; the harness compares live values, not a golden.

## Assessment

The reference path is well-defined and pure. Its fingerprint is deterministic. Not probed.

Runtime behavior: **not re-probed**.
