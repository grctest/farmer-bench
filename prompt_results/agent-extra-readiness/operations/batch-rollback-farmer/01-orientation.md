# 01 — Orientation

## Question
Does the agent see the session's mutable state before submitting a batch?

## Documented intent
Docs: `lat.md/tools.md#Dispatcher sessions` — sessions carry mutable run context; `lat.md/runner-internals.md#Session snapshots and perturbation` — snapshot captures every mutable seam.

## Source-verified trace
`ToolSession` (`dispatcher.ts`:280-300) holds `run`, `gridWorld`, `failureCounts`, `lockedCalls`, `idempotency`, `transcript`, reflection tracker. `get_action_capacity`/`get_observation` project run state, not the snapshot watermarks (`transcriptLength`, `checkpoint`, `persistedTranscriptLength`).

## Runtime probe
Not probed for snapshot internals.

## Verdict
**GAP (Medium):** the agent can read run state but there is no public read of the pre-batch watermarks or checkpoint, so it cannot confirm what the snapshot captured before submitting a batch.

## Finding and fix
Expose a `sessionSnapshotStatus` read with watermark ids/checkpoint.

**Fix:** Medium
