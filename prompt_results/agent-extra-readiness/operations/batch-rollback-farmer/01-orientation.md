# Stage 1 — Orientation

Question: does the agent see the session's mutable state before submitting a batch?

## What works

- **source-verified** the agent-facing observation carries the farm state and clock
  (`engine/observe.ts#buildObservation`), the round budget (`roundsUsed`/`roundsByPhase` via the
  dispatcher envelopes) and work-order views, so the farm-visible state before a batch is
  readable.
- **source-verified** each tool envelope in a batch carries the per-call result and
  `withCurrentRoundMetadata` (dispatcher.ts:1855+), so the agent sees each step's outcome.

## Gaps

- The *session-internal* mutable seams that a rollback would restore (idempotency map,
  failure counts, locked calls, transcript length, grid-store dirty chunks, persisted
  watermark) are not exposed to the agent; there is no batch preview and no post-batch
  "what was rolled back" report.
- `GridTickSnapshot` and the work-order carry-over fields live inside `session.gridWorld.store`
  and `run.state` with no dedicated status tool, as the prompt suspects.

## Fix

- Add a read-only `get_session_state` (or extend `get_observation`) returning
  `{ tick, phase, roundsUsed, transcriptLength, persistedTranscriptLength, gridDirtyChunkCount, pausedOrderIds }`
  so a before/after intra-batch comparison is possible from the tool surface.
