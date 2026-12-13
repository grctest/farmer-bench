# Stage 4 - Failure trigger

## Path

`invokeBatch` inspects each `ToolEnvelope` from `invokeToolInternal` (`dispatcher.ts:1729-1736`). `ok` is derived in `invokeToolCore` from the tool status: `status === 'ok' || 'queued' || 'partial'` (`dispatcher.ts:1610-1611`).

On the first `!result.ok`:

- `CERT_EXAM_FAILED` with exactly one call is the documented exception: no restore, the fee and retry cooldown commit (`:1738-1747`; covered by `tests/unit/runner/invoke-batch-rollback.test.ts:135`).
- Otherwise `restoreSessionMutable(session, snapshot)` runs (`:1748`), the batch may be charged one round (`:1749-1755`), and the loop `break`s (`:1759`). Later calls are never invoked.

## What works

- The trigger is the envelope, not a thrown error, so a tool that returns a rejected envelope (validation, budget, lock, domain rejection) still triggers rollback.
- A thrown handler exception is classified in `invokeToolCore` (`:1477-1493`) and converted to a rejected envelope, which also triggers rollback; the classification distinguishes agent input (`VALIDATION_ERROR`) from programming faults (`HARNESS_ERROR`).
- `results` only contains executed calls, so no later call can mutate state after the restore.
- Envelopes for earlier successful calls are rewritten to `ok:false`, `code:VALIDATION_ERROR`, `reason:'ROLLED_BACK'`, `rolledBack:true`, `failedIndex` (`:1803-1814`), so the agent is told those effects were undone.

## What is missing

- The failed call's own envelope is returned but not cached (`:1791` only runs when `failedIndex === -1`), which is correct for retry; the failure strike survives rollback by design through the monotonic merge in `restoreSessionMutable` (`session-snapshot.ts:122-134`).
- The exception path can leave `harnessErrors` behind - finding F1 in [findings-and-fixes.md](findings-and-fixes.md).
