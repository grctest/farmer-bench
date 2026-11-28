# 01 — Orientation

## Question
Does the agent see the session's mutable state before submitting a batch?

## Documented intent
`lat.md/tools.md#Dispatcher sessions` and `lat.md/runner-internals.md#Session snapshots and perturbation`: sessions carry mutable run context; snapshots capture every rollback seam.

## Source-verified trace
`src/farmbench/runner/dispatcher.ts#ToolSession:280-300` holds `run`, `gridWorld`, `failureCounts`, `lockedCalls`, `idempotency`, `transcript`, reflection tracker and persistence handle. `get_action_capacity`/`get_observation` project `run.state`, not the snapshot watermarks (`transcriptLength`, `persistedTranscriptLength`, `checkpoint`). No tool exposes a `sessionSnapshotStatus` read; grep of `registry*` found none.

## Verdict
**GAP (Medium).** The agent can read farm state but not the pre-batch watermarks/checkpoint, so it cannot confirm exactly what the snapshot captured before submitting a batch.

## Fix
Add a read-only `session_snapshot_status` tool exposing the captured watermarks and checkpoint id (excluding secret material).

**Evidence:** source-verified (`dispatcher.ts#ToolSession:280-300`, `session-snapshot.ts#SessionMutableSnapshot:11-35`, `registry.ts`).
