# Stage 1 — Orientation

Question: do the status tools disclose session limits, failing-batch risk and the snapshot seams before the agent issues the calls?

## What works

- `src/farmbench/runner/limits.ts` publishes the hard limits (`MAX_ARGS_BYTES` 64 KiB, `MAX_CALL_ID_CHARS` 256, `MAX_TOOL_RESULT_BYTES` 512 KiB, `MAX_TRANSCRIPT_ENTRIES` 5,000, `MAX_PARALLEL_RUNS_CAP`) and `sessionOperatorTelemetry` exposes round/phase state, active and impending `phaseLocks` and (on verification) the snapshot-cache digest (`src/farmbench/runner/dispatcher.ts`, `lat.md/runner-internals.md#Guards, limits, and validation`) (source-verified).
- The prompt states the round budget and the batch contract (12 calls max, `end_phase` last).

## What is broken or missing

- Rollback risk itself (what a failed batch restores) is not disclosed in a tool readout; it is documented only in `lat.md/runner-internals.md#Session snapshots and perturbation`. Minor for an agent, since rollback is automatic.

## Evidence

- Source-verified: `limits.ts`; `dispatcher.ts` telemetry.
