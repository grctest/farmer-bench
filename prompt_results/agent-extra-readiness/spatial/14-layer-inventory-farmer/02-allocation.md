# Stage 2 — Allocation

Grid allocation must create a typed array for every declared name, not moisture alone.

## What works

`allocFieldGrid` (`layers.ts:97-129`) loops `LAYER_NAMES` and allocates one `Float32Array(grid.cells)` per name, then loops `QUALITY_CHANNELS` for `runningDayQ`, plus `tickWeight`, `tickWeightThermal`, `qDay`. Its live caller is `ensureFieldGrid` (`src/farmbench/engine/spatial/grid-tick.ts:409-416`), itself called from `applyGridTickToState` (`:826`) and restore (`:86` in `io.ts`). `[runtime-probed]` 10 m / 1000×1000 m world produced 10,000 cells, 4 chunks, all 24 arrays correctly sized.

## What is broken or missing for an AI agent

Allocation is complete but `seedSoils` (`:137-159`) only perturbs nitrogen and moisture; 12 rasters remain at fill values until a kernel is wired. This is documented, not accidental, but it means an agent cannot read a changed value for most names.

## How to fix it

No allocation fix needed. If "full inventory" must be literal, wire the reserved rasters (see stage 3 fix) instead of adding buffers.

## Evidence

[source-verified] `layers.ts:97-129`, `grid-tick.ts:375-438`; caller chain `applyGridTickToState` → `ensureFieldGrid` → `allocFieldGrid`. [runtime-probed] harness geometry/layer counts above.
