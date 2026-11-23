# Stage 7 — Visible degradation

## Question

Is the cap fallback observable to the agent through state or observation, not only in an internal log?

## Intended contract (docs)

`lat.md/spatial-internals.md#Level of detail` (line 29) says LOD decisions mark a degraded run with a non-null warning, and `lat.md/spatial-realism.md#Grid truth` (line 17) notes `gridTickEnabled` gating. `lat.md/error-model.md#Fallback warnings` (lines 33-37) says recoverable degradations are recorded as warnings rather than swallowed, and `lat.md/tools.md#Observations` (lines 21-24) says notices/alerts reach the agent.

## What works

- The **LOD** degradation path is genuinely visible. Forcing `maxGridMB:1` on the `--seed 1` 1 m field produced `GRID_LOD_DOWNGRADE` notice `NOTICE-GRID-LOD-F-001`, `allocFieldGrid` used `cellM:5`, `liveGrid.cellM:5`, and the warning string was present in `get_observation`. This proves `applyGridTickToState` (`:703-716`) → `state.notices` → `buildObservation` is a live, observable channel (probe `forcedLod`).
- The same probe returned a coherent `get_grid_status.liveGrid` with `cellM:5`, checksum, field moisture, and zone moisture (`Z-01`), so an agent that asks can detect a downgrade through either notices or the grid tool.
- `src/farmbench/core/fallback-warnings.ts#withFallbackWarnings`/`#recordFallbackWarning` exists and is used elsewhere (e.g. `grid-tick.ts:848-852` for `NUTRIENT_SCALE_FALLBACK`), so the project has a working warning mechanism the mask fallback could use.

## What is broken or missing for an AI agent

- **The cap fallback is invisible.** The `--seed 1` cap probe showed `maskFallbackNoticeCount:0`, `observationMentionsFallback:false`, and no coverage-mode field anywhere in the work-order view; the note dies in `noteMaskFallback` because no live caller supplies `onNote` (Stage 6). The agent sees a clean 100% permille order and has no way to know its 1 m cell mask was never built.
- **No degradation is expected at the default 256 MB grid cap anyway.** The 1 m 40-acre raster is ~16.7 MB (`estimateGridMB(161800, 27)`), so `decideLOD` returns `degraded:false` and no `GRID_LOD_DOWNGRADE` notice. The only fidelity loss the persona can actually trigger at 1 m is the silent mask fallback — the one channel with no visibility.
- **Fallback warnings and notices are disjoint channels.** `recordFallbackWarning` writes to an attempt-scoped warning sink, while `GRID_LOD_DOWNGRADE` writes to `FarmState.notices`; `get_grid_status` reads neither. An agent has no single place to ask "was any realism fidelity degraded this phase?".
- **Stale checksum blunts change detection.** As noted in Stage 5, `liveGrid.checksum` did not change across 8 ticks of changing moisture, so an agent watching the readout would not see raster advancement from the checksum alone.

## Fix

1. Emit a typed `WORK_ORDER_COVERAGE_FALLBACK` notice from `src/farmbench/engine/scheduler/index.ts` and the scheduler tool handler through a shared sink, and add an `Observation.degradations` array that folds together `GRID_LOD_*`, `WORK_ORDER_COVERAGE_FALLBACK`, and `recordFallbackWarning` entries.
2. Add a `coverageMode` field to `workOrderCoverageView`/`get_grid_status` with values `cell-mask`, `permille-fallback`, or `not-applicable`, computed from whether `coverageGridForOrder` returned a grid.
3. Refresh or lazily compute `liveGrid.checksum` so it tracks rasters after every Night, giving agents a direct observable signal of grid advancement.

## Evidence citations

`src/farmbench/engine/spatial/grid-tick.ts#GRID_LOD_NOTICE_CODE:121-122`, `:703-716`; `src/farmbench/engine/spatial/parallel/lod.ts#decideLOD:82-117`, `#DEFAULT_MAX_GRID_MB:34`; `src/farmbench/core/fallback-warnings.ts#recordFallbackWarning`; `src/farmbench/engine/spatial/grid-tick.ts:845-853`; `src/farmbench/engine/observe.ts#buildObservation`; `--seed 1` probe fields `forcedLod`, `cap.live`, `tickCadence.phases[*].stat.checksum`.
