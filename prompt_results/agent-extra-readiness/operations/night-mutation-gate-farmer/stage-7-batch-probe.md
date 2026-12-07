# Stage 7: Batch probe

Can a mutation slip through inside a batch that is otherwise allowed?

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Yes | `invokeBatch` |
| Reachable | Yes | Batch entry |
| Executed | Yes | Per-call `invokeToolInternal` |
| Effective | Yes | Gate re-entered per call |
| Observable | Yes | Per-call envelopes |
| Settled | Yes | Snapshot/rollback on failure |
| Repeatable | Yes | Deterministic |

## Trace

- Loop: `invokeBatch` iterates calls and awaits `invokeToolInternal` for each
  (`src/farmbench/runner/dispatcher.ts:1708-1716`).
- Re-entry: `invokeToolInternal` → `invokeToolCore` (`dispatcher.ts:961`), where the Night gate
  is evaluated per atomic call (`dispatcher.ts:1153`). The gate is not a one-time pre-check on
  the batch.
- Rollback: on a failed call the session is restored from the pre-batch snapshot
  (`dispatcher.ts:1728`), so a partially applied batch cannot leave a mutation behind.
- Ordering guard: `end_phase`/`end_day` must be final (`dispatcher.ts:1669-1683`).
- Source symbol: `invokeBatch` (`dispatcher.ts:1655`).
- Evidence class: source-verified.

## Verdict

Functional. Each atomic call re-enters the gate; no batch-level bypass found.
