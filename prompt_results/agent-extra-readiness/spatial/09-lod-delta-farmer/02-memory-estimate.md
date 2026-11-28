# Stage 2 — Memory estimate

`src/farmbench/engine/spatial/parallel/lod.ts#estimateGridMB:38-44` computes `cells × layers × LAYER_BYTES / 1,048,576` with `LAYER_BYTES = 4` (`:31`) and `DEFAULT_MAX_GRID_MB = 256` (`:34`). `[SOURCE]`

## `--seed 1` probe [RUNTIME]

- `estimateGridMB(1_000_000, GRID_ESTIMATE_LAYERS=27) = 102.997 MB`.
- `estimateGridMB(10_000_000, 27) = 1,029.968 MB` — well past the 256 MB cap, so a 1 m request must coarsen.
- `GRID_ESTIMATE_LAYERS` is `18 + 6 + 3 = 27` (`grid-tick.ts:120-121`); `lat.md/spatial-internals.md#Level of detail:37` states 27.

## Verdict

PASS for the engine estimate. F4 records that `scripts/bench/parallel-bench.ts:307-309,362-363` still hard-codes 12 layers, understating the live projection by >2.7×.

**Fix:** import `GRID_ESTIMATE_LAYERS` in the bench.
