# Stage 3 — Allocation

## Question

Drive `allocFieldGrid`; are rasters really allocated per layer, or only described as a no-op helper?

## Intended contract (docs)

`lat.md/spatial-realism.md#Grid truth` (line 17) states `allocFieldGrid` allocates storage and `applyGridTickToState` advances the world, gated by `gridTickEnabled`. `lat.md/design-decisions.md#Realism behind data presence` (lines 31-35) requires standard runs to allocate nothing. `lat.md/scoring#Season orchestration` is not involved; the grid is a run-scoped world.

## What works

- `src/farmbench/engine/spatial/layers.ts#allocFieldGrid:97-129` really allocates: one `Float32Array(grid.cells)` for each of the 18 `LAYER_NAMES`, 6 `runningDayQ` channels, `tickWeight`, `tickWeightThermal`, and `qDay`, then fills N/P/K/pH/OM/moisture from `AllocSoils`. This is not a no-op helper.
- It has **live callers**: `src/farmbench/engine/spatial/grid-tick.ts#ensureFieldGrid:319` (production) and `src/farmbench/engine/spatial/io.ts#restoreGrid:85` (snapshot restore). The production chain is `runTick` → `createStandardSystems` agronomy system → `createAgronomySystem().run` tail (`agronomy.ts:1448`) → `applyGridTickToState` (`:673`) → `ensureFieldGrid` (`:286`) → `allocFieldGrid`. The audit therefore rejects the "tests-only" suspicion.
- The probe confirmed the effect: `gridWorld.store.size` went `0 → 1` on the first `end_phase`, liveGrid appeared with `cellM:1`, and `snapshotSessionGrid` recorded 18 layers plus `tickWeight`, `tickWeightThermal`, `qDay`, and `runningDayQ` (`sp04-ticks.ts`, `sp04-lod.ts`).
- Standard runs stay unallocated: `gridTickEnabled` returns `false` (`grid-tick.ts:217-222`) and `applyGridTickToState` returns the input by reference (`:679`), matching the legacy-hash contract.

## What is broken or missing for an AI agent

- **Allocation is invisible until a tick happens.** `createRun`/`createSession` leave the world empty; `get_grid_status` reports `liveGrid:null` with no reason (Stage 1). The agent cannot verify "rasters are allocated" at orientation time; it must first advance a phase and re-read.
- **Allocation is lazy and implicit rather than a declared run transition.** The scenario comment (`scenario.ts:259,265`) says raster allocation is "deferred to §B", so a run that never ticks (e.g. an early bankruptcy or a read-only probe) has a `gridRef` but no rasters. No tool exposes `world`/`allocated` state before the first tick.
- **LOD can silently change what was allocated.** `ensureFieldGrid` passes `decision.cellM` (not the requested `cellM`) to `allocFieldGrid` (`grid-tick.ts:319-325`); at the default 256 MB cap a 1 m 40-acre field is only 16.7 MB, so the persona gets 1 m — but nothing in the allocation result tells the agent whether it got its requested fidelity except a later notice/field (Stage 7).

## Fix

1. Expose an explicit `allocated` flag and `cellM` actually used on `get_grid_status` (derived from `gridEntryFor`), distinguishing `not-allocated-yet` from `no-grid-world`.
2. Either allocate rasters at scenario build for realism runs (and keep them out of canonical state), or add a tool `ensure_grid` that lets the agent allocate and receive the LOD decision before relying on cells.
3. Include the LOD `decision` (`requestedCellM`, `allocatedCellM`, `estMB`) in the get_grid_status payload rather than only in a notice.

## Evidence citations

`src/farmbench/engine/spatial/layers.ts#LAYER_NAMES:36-55`, `#QUALITY_CHANNELS:23-30`, `#allocFieldGrid:97-129`; `src/farmbench/engine/spatial/grid-tick.ts#ensureFieldGrid:286-349`, `#applyGridTickToState:673-828`, `#gridTickEnabled:217-222`; `src/farmbench/engine/spatial/io.ts#restoreGrid:79-97`; `src/farmbench/engine/agronomy.ts:1442-1452`; `src/farmbench/engine/scenario.ts:255-265`; `--seed 1` probe fields `allocationObservability`, `tickCadence.storeBefore/storeAfter`, `snapshotEvidence.sample.layerCount`.
