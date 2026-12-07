# Stage: idempotency and transactional batches

Whether reused `callId`s replay safely and whether `invokeBatch` rolls back
atomically. Runtime not re-probed; source-verified.

## Evidence matrix

| Gate | Result | Evidence |
| --- | --- | --- |
| Exposed | Yes | `invokeTool`, `invokeBatch` |
| Reachable | Yes | provider loop and scripted paths |
| Executed | Not re-probed | No runtime probe authorized |
| Effective | Source-verified | content-addressed key + snapshot restore |
| Observable | Yes | envelopes carry codes and rollback metadata |
| Settled/durable | Yes | session snapshot includes idempotency map |
| Repeatable | Yes | key derived from name/args/callId |

## Trace

- **Tool/schema:** `invokeTool` (`runner/dispatcher.ts:913`) and
  `invokeBatch` (`:1655`).
- **Handler/idempotency:** `idempotencyKey(session, name, args, callId)`
  (`dispatcher.ts:889-890`) is content-addressed; cached results are returned
  (`:919-920,953-954`) and stored after execution (`:983`). Call ids are capped
  at `MAX_CALL_ID_CHARS = 256` (`runner/limits.ts:16`).
- **Batch transactionality:** `invokeBatch` snapshots mutable session state
  (`dispatcher.ts:1698`), executes calls in order, and on the first failure
  restores the snapshot (`:1728`) and breaks (`:1739`). Earlier successful
  results are returned with `reason: 'ROLLED_BACK'`, `rolledBack: true` and
  `failedIndex` (`:1784-1793`). Store writes and the transcript tail roll back
  together (`:1736-1738`).
- **Batch limits:** more than `MAX_TOOL_CALLS_PER_ROUND = 12`
  (`limits.ts:13`) returns `BATCH_TOO_LARGE` (`dispatcher.ts:1659-1667`);
  `end_phase`/`end_day` must be final (`:1669-1683`); certification exams must
  be alone (`:1684-1697`).
- **Persisted state/invariants:** `snapshotSessionMutable`/`restoreSessionMutable`
  include `idempotency` (`runner/session-snapshot.ts:28,87,135`).
- **Observation/alert:** rollback metadata is agent-visible in the envelope.
- **Ledger/NAV:** ledger/event rows are content-addressed and converge on retry,
  so rollback does not duplicate postings.
- **Evidence class:** source-verified.

## Notes

- A reused `callId` with changed args produces a different key (args are in the
  hash), so a stale result cannot replay for new args.
- Rolled-back successes are relabeled `VALIDATION_ERROR` even though they had
  succeeded before the failing call (see finding DPF-02).
