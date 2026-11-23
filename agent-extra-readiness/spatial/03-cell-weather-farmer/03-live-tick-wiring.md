# Stage 3 — Live tick wiring

## Question

Confirm `updateDirtyChunks` calls `cellDelta` inline on dirty chunks and writes its values into `moistureMm` and the running-day channels — a real state mutation, not a computed-and-discarded value.

## Intended contract (docs)

`lat.md/spatial-realism.md#Grid truth` says rasters advance on a fixed grid cadence in dirty chunks and `applyGridTickToState` advances the world. `lat.md/architecture.md#Run lifecycle` places tick work behind `endPhase` → `runTick`; `lat.md/simulation.md#Tick ordering` fixes system order. The grid tick header (`src/farmbench/engine/spatial/grid-tick.ts:9-13`) places its single call at the tail of the agronomy system, after scheduler and before livestock.

## What works

- **Single live call site:** `src/farmbench/engine/agronomy.ts:1273` calls `applyGridTickToState(withInventory, seed, context.completedClock, { ...(options.gridWorld ...) })` at the tail of `createAgronomySystem().run`; grep finds no other production caller.
- **Gate and allocation:** `src/farmbench/engine/spatial/grid-tick.ts#applyGridTickToState:673-702` checks `#gridTickEnabled:217`, reads regional weather with `weatherForRunDay:681`, and allocates/reuses a run-scoped entry with `#ensureFieldGrid:286-349` (keyed `seed::fieldId`, with `seedSoils` and an LOD decision).
- **Dirty discipline:** at `:770-778`, chunks are marked all when a work order progressed, when local precip > 0, or when a hail event is active; `#updateDirtyChunks:385` immediately returns when no chunk is dirty (`:407-408`).
- **Inline delta and real writes:** `:429` calls `cellDelta`; `:439` calls `cellWeatherInputs(dayPrecipMm/4, tMinC, tMaxC, delta)`; `:446-455` calls `waterCellTick` and writes `layers.moistureMm[cellIndex] = water.waterMm`; `:497-526` accumulates all six quality channels into `runningDayQ`, `tickWeight`, `tickWeightThermal`, `thermalUnweighted` and `thermalCount`; `:529-532` marks the rollup cache dirty.
- **Observable mutation:** probe `s03-season.ts` watched `get_grid_status.liveGrid.zoneMoistureMm` move to `131.63` after 24 phases and `153.95` after 324 phases; checksum changed to `32496af0`. Probe `s03-determinism.ts` confirmed the same values across two `--seed 1` sessions.

## What is broken or missing for an AI agent

- The M/A/E tick deliberately does not refresh the archive checksum (`grid-tick.ts:805-808`), so the checksum an agent sees is the last Night close/allocation value, not current per-cell truth.
- The values that would make weather *matter* are not closed (F1) or consumed (F4): the running-day channels are written but `closeNightChunks` is skipped for zone-planted fields, and those channels are then never zeroed because the fallow branch at `:752` only clears dirty bits.
- `updateDirtyChunks` derives `cropId` from `field.cropStand` (`:780-801`), which is undefined in realism planting, so `gddTick` is always `0` and no thermal weight accrues during a normal season.

## Fix

1. Derive `cropId`/`baseTempC` from the zone stand (F1) so the GDD path is exercised in realism.
2. Zero `runningDayQ`/weights on the fallow branch at `:752`, and refresh a cheap per-chunk checksum if the agent is meant to trust M/A/E checksums.
3. Add the running-day/quality read to `get_grid_status` (F5) so a probe can observe the write directly rather than importing `lastGridTickStats()`.

## Evidence citations

`src/farmbench/engine/agronomy.ts:1273`; `src/farmbench/engine/spatial/grid-tick.ts#applyGridTickToState:673`, `#updateDirtyChunks:385`, `:429`, `:439`, `:446-455`, `:497-526`, `:529`, `:770-778`, `:805-808`; probes `s03-season.ts`, `s03-determinism.ts`. Findings F1/F4/F5 in [findings-and-fixes.md](findings-and-fixes.md).
