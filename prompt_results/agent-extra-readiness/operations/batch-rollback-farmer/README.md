# Batch-rollback farmer — agent-readiness audit

Lens: a failed batch restores every mutable seam that the snapshot actually captures. Persona:
an AI agent submitting multi-call batches on one fixed-seed session and comparing the session
state immediately before and after a failed batch (no live model provider, no fresh-run
comparison).

**Verdict: NOT-READY.** `invokeBatch` takes a `SessionMutableSnapshot` but never calls
`restoreSessionMutable`: a failed step does not abort the batch, later calls still run, and no
seam is rolled back. This contradicts `lat.md/tools.md`, which promises transactional rollback
on the first failure. The restore function is otherwise complete but has no production caller,
and the snapshot omits several mutable session seams.

## Stage documents

| # | Stage | Document | Headline |
|---|---|---|---|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | Session state is readable; no batch preview. |
| 2 | Snapshot | [02-snapshot.md](02-snapshot.md) | Captures 18 seams, grid deep-cloned, `run` by reference. |
| 3 | Batch execute | [03-batch-execute.md](03-batch-execute.md) | Each step runs through `invokeToolInternal` in order. |
| 4 | Failure trigger | [04-failure-trigger.md](04-failure-trigger.md) | A failure neither aborts nor skips later calls. |
| 5 | Restore | [05-restore.md](05-restore.md) | `restoreSessionMutable` exists, unwired. |
| 6 | Grid residue | [06-grid-residue.md](06-grid-residue.md) | Grid restore code is correct but unreachable. |
| 7 | Resume/carry-over residue | [07-resume-carryover-residue.md](07-resume-carryover-residue.md) | `run` by reference would revert state; omitted seams would not. |
| 8 | Evidence and settlement | [08-evidence-settlement.md](08-evidence-settlement.md) | No rollback probe; docs contradict code. |

See [findings-and-fixes.md](findings-and-fixes.md).

## Evidence labels

**source-verified** = read in this checkout; **committed-artifact** = committed doc/artifact;
**runtime-probed** = executed here (none; no targeted test was indispensable);
**historical** = CHANGELOG/lat.md past change.
