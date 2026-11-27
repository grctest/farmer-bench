# Stage 1 — Orientation

Before issuing batched calls the agent should know the session limits, the failing-batch rollback contract and which seams are snapshotted; this stage checks what is actually disclosed.

## Intent (docs)

`lat.md/runner-internals.md#Session snapshots and perturbation` says batch rollback snapshots every mutable seam; `#Guards, limits, and validation` publishes `MAX_ARGS_BYTES = 64 KiB`, `MAX_TOOL_CALLS_PER_ROUND = 12`, `MAX_TRANSCRIPT_ENTRIES = 5,000`, `MAX_PARALLEL_RUNS_CAP = 32`.

## Source-verified

- Limits live in `src/farmbench/runner/limits.ts:9-34`: `MAX_ARGS_BYTES` (`:10`), `MAX_TOOL_CALLS_PER_ROUND` (`:13`), `MAX_CALL_ID_CHARS` (`:16`), `MAX_TRANSCRIPT_ENTRIES` (`:19`), `MAX_PARALLEL_RUNS_CAP` (`:34`). Operator settings may lower but never raise them (`:4-6`).
- `invokeBatch` (`runner/dispatcher.ts:1606-1618`) enforces the batch-size cap with `BATCH_TOO_LARGE` and rejects misplaced `end_phase`/`end_day` with `PHASE_ADVANCEMENT_NOT_FINAL` (`:1620-1634`). Both are rejections *before* the snapshot is taken (`:1635`), so no rollback is needed.
- The session's `rounds.used/left/max` are part of `engine/observe.ts#observationCacheKey` and reach the agent's observation; the transcript-tail limit, batch rollback semantics, and provider semaphore state (`ProviderSemaphore.active/waiting`, `semaphore.ts:44-52`) are **not** exposed in the observation or a status tool.

## Consequence

A contending-session agent sees round budget but not that a failed batch will roll back its store rows or that another provider may hold a semaphore slot. The rollback contract is discoverable only from source, not from the tool surface (F4).
