# Concurrent-rollback snapshot farmer

Audit lens: a failing transactional batch under two contending provider sessions must restore every mutable seam exactly - failure state, locks and cached spatial data must survive a rollback honestly rather than leaking across sessions.

- Prompt: `prompts/extra-prompts/integrity/15-concurrent-rollback-snapshot-farmer.md`
- Fixed setup: seed 42, current ruleset, "standard diversified farm", 365 days.
- Runtime: **not re-probed**.
- Overall verdict: **Partially functional -> Partially functional** (unchanged; enhancement pass confirmed all three findings)

## Technical result

- `snapshotSessionMutable`/`restoreSessionMutable` cover the documented seam list, and the committed contract spec pins the exact key set (`tests/unit/zz-todo-v3-contracts.test.ts:224-255`).
- Failure counts and locked calls are restored monotonically, so the 3-strike lock survives a rollback (`src/farmbench/runner/session-snapshot.ts:116-134`).
- The grid is deep-cloned and the roll-up cache is cleared (`src/farmbench/runner/session-snapshot.ts:37-63`, `:141-147`); a committed spec proves the restored grid still ticks (`tests/unit/runner/invoke-batch-rollback.test.ts:61-102`).
- `ProviderSemaphore` is FIFO, abort-safe and idempotent (`src/farmbench/runner/semaphore.ts`, `tests/unit/runner/semaphore.test.ts`).

## Economic result

Not applicable to this lens.

## Gaps (why not "Fully functional")

- **High** - the durable rollback (`truncateRunAfter`) is keyed on `runId`, not on the session, so one contending session's failed batch deletes rows committed by the other session after its checkpoint (see `findings-and-fixes.md` F15-1).
- **Medium** - transcript restore is length-only: when a commit trimmed the transcript during the batch, the dropped head entries are not restored and the post-snapshot tail remains (F15-2).
- **Low** - after a rollback, the contending session's `lastCommitted` watermark still points at deleted rows, so its next commit can merge stale ids or over-truncate (F15-3).

## Enhancement pass

- F15-1 confirmed: `checkpointRun` is run-scoped and `truncateRunAfter` deletes by `run_id` only, then zeroes both watermarks (`src/farmbench/persistence/run-store.ts:1042-1124`). Fix improved: `RunCheckpoint` does not carry the watermarks, and the fix overlaps F15-3's generation idea.
- F15-2 confirmed at `src/farmbench/runner/session-snapshot.ts:136-140` (length-only restore vs. `splice` trims at `dispatcher-transcript.ts:105-114`, `session-commit.ts:109-116`).
- F15-3 confirmed at `src/farmbench/runner/session-snapshot.ts:151-159` and `src/farmbench/runner/session-commit.ts:62-75`.
- Counts: **3 confirmed / 0 corrected / 0 invalidated / 0 new**. Runtime not re-probed.

## Stage index

| Stage | Document | Result |
| --- | --- | --- |
| 1 Orientation | [stage-01-orientation.md](stage-01-orientation.md) | Partial |
| 2 Mutable seam coverage | [stage-02-seam-coverage.md](stage-02-seam-coverage.md) | Works (except transcript content) |
| 3 Monotonic counters | [stage-03-monotonic-counters.md](stage-03-monotonic-counters.md) | Works |
| 4 Grid and cache | [stage-04-grid-cache.md](stage-04-grid-cache.md) | Works |
| 5 Evidence | [stage-05-evidence.md](stage-05-evidence.md) | Partial (single-session specs only) |

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).
