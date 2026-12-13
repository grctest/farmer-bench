# Stage 1 - Orientation

The agent's pre-batch view is the observation surface built by `src/farmbench/engine/observe.ts#buildObservation` and returned by `get_observation` through `src/farmbench/runner/dispatcher.ts#invokeTool`.

## What works

- `get_observation` is an ordinary tool call: it goes through `invokeTool` -> `invokeToolInternal` -> `invokeToolCore` (`dispatcher.ts:924`, `:949`, `:1008`), is idempotent per round (`idempotencyKey`, `dispatcher.ts:901`), and is transcript-recorded (`dispatcher.ts:987`).
- The observation carries the state the batch is about to mutate: work orders with `status`, `priority`, `pausedDay`, `resumeConditions`, `stale` (`src/farmbench/engine/observe.ts#WorkOrderObservation`, `observe.ts:1651`), plus alerts, deadlines and activity.
- Every envelope carries `stateHash` and `navCents` (`ToolEnvelopeBase`, `dispatcher.ts:321`), so the agent has a before/after digest for `run.state`.
- Round and three-strike lock telemetry is attached to `get_observation` via `src/farmbench/tools/tool-codes.ts#withObservationRounds` (`dispatcher.ts:1559`).

## What is missing for an AI agent

- The orientation digest covers `run.state` only. `session.gridWorld` (the raster store) is not part of `run.state`, so `stateHash` cannot testify about grid rollback; the agent must use `get_grid_status` for that (see below).
- `GridTickSnapshot` (`src/farmbench/engine/spatial/grid-tick.ts:1445`) is a persistence record read only through `src/farmbench/persistence/grid-snapshots.ts`; the agent-facing live raster truth is `get_grid_status` instead.

## What works

- `get_grid_status` (`src/farmbench/tools/registry/grid.ts:138`, domain `observe`, read-only) returns `liveChecksum: gridLiveChecksum(world)` plus per-field entry checksums when the dispatcher supplies `gridWorld`, `seed` and `rollupCache` (`dispatcher.ts:1458-1474`). The agent can therefore compare the raster checksum before and after a failed batch.

## What is broken

- `liveGridSummary` calls `lastGridTickStats()` with no world (`tools/registry/grid.ts:86`), so the LOD/tick block falls back to the process-global `lastStats` (`grid-tick.ts:280-290`) instead of `context.gridWorld.lastStats`. Under concurrent sessions the agent can see another run's tick stats - finding F5.

## Fix

Pass `context.gridWorld` to `lastGridTickStats` in `liveGridSummary`.
