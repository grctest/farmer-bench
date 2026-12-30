# 01 — Orientation

## Question

Does the agent see the session's mutable state before submitting a batch?

## What works

- `get_observation` (`src/farmbench/tools/registry/observe.ts`, built by
  `src/farmbench/engine/observe.ts#buildObservation`) publishes the clock,
  fields, work orders (with `pausedReason`, `pausedDay`, `pausedDays`,
  `overdueDays`), inventory, notices, and the current round budget.
- `get_work_orders` (`src/farmbench/tools/registry/observe.ts` order 3) returns the full
  `state.workOrders` records, including carry-over fields such as
  `resumeConditions`, `pausedDay` and `pausedYearIndex`.
- `sessionOperatorTelemetry` (`src/farmbench/runner/dispatcher.ts`) is
  attached to `get_observation` results and reports `phase`, `roundsUsed`,
  `roundsLeft`, `transcriptLength`, `phaseLocks`, `queuedWorkOrderIds`,
  `unfinishedWorkOrderIds` and `capacityResources` (plus spatial telemetry).
- `get_grid_status` (`src/farmbench/tools/registry/grid.ts` order 1.7) is the
  read that exposes grid truth: live `cellM`, live `checksum`,
  `liveChecksum`, zone moisture, LOD diagnostics and active order coverage. It
  never dumps the raster itself.

Seed-1 probe `probes/probe-intra-batch-rollback.seed1.out` confirms the
orientation path works: `get_observation` returns `ok`, the pre-batch work
order count is visible (`0`), `roundsUsed = 1`, `transcriptLength = 1`, and a
pre-batch snapshot can be taken via `snapshotSessionMutable`.

## What is missing for an agent

- **No surface exposes the snapshot seams themselves.** The agent can see
  operational state, but not the session's `idempotency`, `failureCounts`
  (beyond `phaseLocks`), reflection tracker counters, `persistedTranscriptLength`
  or the cloned grid store that `snapshotSessionMutable` captures. There is no
  read that reports whether the last batch was rolled back, which call failed,
  or what the restored watermark was.
- **Grid snapshot truth is only visible with a run store.** `get_grid_status`
  reports persisted `snapshotLayers` / `snapshotId` only when a `db` and `runId`
  are attached (`src/farmbench/tools/registry/grid.ts`). A default
  `createSession(run)` has no persistence, so the `GridTickSnapshot` path
  (`src/farmbench/engine/spatial/grid-tick.ts#GridTickSnapshot`) is not
  observable there. Only the live checksum is.
- The two `ToolFailureData` fields that would confirm a rollback,
  `rolledBack` and `failedIndex` (`src/farmbench/runner/dispatcher.ts`
  lines 372–373), are declared but never populated by any code path.

## Status

- Evidence class: `runtime-probed (dispatcher)` + `source-verified`.
- Outcome: orientation of normal mutable state **works**; orientation of
  snapshot/rollback state **is missing** (see finding F5 in
  [findings-and-fixes.md](findings-and-fixes.md)).

