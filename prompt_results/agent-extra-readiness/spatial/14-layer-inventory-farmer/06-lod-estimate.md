# Stage 6 — LOD estimate

Reconcile the estimate layer count with actual allocation, noting the documented divergence.

## What works

`GRID_ESTIMATE_LAYERS` (`grid-tick.ts:120-121`) = `LAYER_NAMES.length + QUALITY_CHANNELS.length + 3`. It is used only by `decideLOD` (`:392-397`) and `gridMemoryMBForEstimate` (`:1043`); the real inventory is `allocFieldGrid`. `[runtime-probed]` `GRID_ESTIMATE_LAYERS=27`, matching 18+6+3 allocated arrays exactly.

## What is broken or missing for an AI agent

No divergence inside the engine: the documented "divergence" is with the bench estimator (`scripts/bench/parallel-bench.ts`, which counts logical layers differently), not with allocation. The in-code comment at `grid-tick.ts:117-118` says so but is easily misread.

## How to fix it

Clarify the comment to say "27 = 18 + 6 + 3; the bench uses a different logical count" and cite `lat.md/spatial-internals.md#Level of detail`. No behavior change.

## Evidence

[source-verified] `grid-tick.ts:114-121,392-397,1038-1044`. [runtime-probed] harness `gridEstimateLayers=27`.
