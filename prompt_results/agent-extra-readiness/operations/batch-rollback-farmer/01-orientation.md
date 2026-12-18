# Stage 1 — Orientation

Question: does the agent see the session's mutable state before submitting a batch?

## What works

- **source-verified** `src/farmbench/engine/observe.ts#buildObservation` projects fields, herds,
  work orders, alerts, deadlines, notices, cash-flow runway and previous-day result into one
  `Observation`; the dispatcher attaches round metadata (`roundsUsed`/`roundsLeft`/`phaseClosing`)
  to every `ToolEnvelope` (`dispatcher.ts#ToolEnvelopeBase`, :319-339) via `withCurrentRoundMetadata`.
  Live caller chain: `providers/session.ts#runProviderDay` → `get_observation` → `invokeTool` →
  `invokeToolDispatch` → `observationWithSessionContext` (`dispatcher.ts:1048-1053`).
- **source-verified** each batch result keeps its own envelope, so the agent sees each step's outcome
  (`dispatcher.ts#invokeBatch` :1838-1857, `dedupe: 'fresh'|'cached'|'conflict'`).
- **source-verified** `get_grid_status` (`tools/registry/grid.ts:138`, phase `*`, `readOnly: true`)
  publishes grid geometry, a live checksum, cache telemetry, active orders (`id`, `operation`,
  `status`, `progressPct`), `dirtyZones`, and `snapshotLayers` with `snapshotId`, `layer`,
  `deltaChecksum` and `dirtyChunkIds` (:214-251). This is the read that exposes the
  `GridTickSnapshot`-shaped grid evidence named in the prompt.
- **source-verified** work-order carry-over is partially visible: `get_action_capacity`
  (`tools/registry/scheduler.ts:194`) publishes `pausedOrders` (`id`, `status`, `pausedDay`,
  `predictedClearTick`, :250-264, :328), and `get_work_order_resume` (:1176) returns a resume
  verdict. Observation surfaces a `paused_operator` alert naming `repair_machine` +
  `activate_work_order` (`lat.md/tools.md:33`).

## Gaps

- No read exposes the **session-internal mutable seams a rollback would restore**: idempotency map,
  failure counts, locked calls, `callIdFingerprints`, `harnessErrors`, transcript length,
  `persistedTranscriptLength` watermark, `gridWorld.lastStats`, or the work-order carry-over fields
  `pausedReason`/`pausedYearIndex`/`overdueBumps`/`resumeConditions`/`resumeAfterTick`/
  `committedZones`/`zoneProgress`. There is no batch preview and no post-batch "what was rolled
  back" report. Live caller chain for the absence: `providers/session.ts:1191` →
  `dispatcher.ts#invokeBatch` → returns results only; no session-state read exists.
- `get_grid_status` never dumps the raster (cells page at 25; :144) and its `snapshotLayers` come from
  the **persisted** grid snapshot store, not from the in-memory `session.gridWorld.store` that a batch
  mutates — so it cannot by itself prove an intra-batch raster reversion.
- `ToolFailureData.rolledBack` and `.failedIndex` (`dispatcher.ts:369-370`) look like rollback
  observability but are never populated (see stage 8).

## Fix

- Add a bounded read-only `get_session_state` (or extend `get_observation`) returning
  `{ tick, phase, roundsUsed, transcriptLength, persistedTranscriptLength, idempotencyCount,
  lockedCallCount, gridDirtyChunkCount, gridChecksum, pausedOrderIds }`, and expose the full carry-over
  record through `get_work_order_resume`. This makes the intra-batch before/after comparison possible
  from the public tool surface, which is the prompt's core requirement.

## Evidence

source-verified; no runtime probe.
