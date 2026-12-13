# Batch-rollback farmer - agentic readiness audit

Narrow lens: **a failed batch restores every mutable seam that the snapshot actually captures**, through the public tool surface and the 365-day season.

- **Verdict:** the transactional batch path is live, snapshot-first, restore-on-first-failure and grid-safe for the seams it captures. Two mutable session seams are not captured (`harnessErrors`, transcript content under a >5 000-entry splice) and one spatial diagnostic read is not world-scoped. No high-severity break was found; work-order and grid rollback are both observable.
- **Severity counts:** Critical 0, High 0, Medium 1, Low 5. See [findings-and-fixes.md](findings-and-fixes.md).
- **Evidence style:** source-only (symbol + live-caller chain). No dispatcher or `--seed 1` runtime probe was executed in this batch; runtime behaviour is **not re-probed** (see [verification.md](verification.md)).

## Stage documents

1. [Orientation](stage-1-orientation.md) - what the agent can read before submitting a batch.
2. [Snapshot](stage-2-snapshot.md) - what `snapshotSessionMutable` captures and clones.
3. [Batch execute](stage-3-batch-execute.md) - `invokeBatch` applying steps in order.
4. [Failure trigger](stage-4-failure-trigger.md) - deterministic abort and skipped later calls.
5. [Restore](stage-5-restore.md) - watermarks, idempotency, transcript, durable rows.
6. [Grid residue](stage-6-grid-residue.md) - deep-cloned raster restore.
7. [Carry-over residue](stage-7-carryover-residue.md) - `run.state` held by reference and work-order carry-over.
8. [Evidence and settlement](stage-8-evidence-settlement.md) - what the agent can observe to confirm rollback.

## Design sources

- `lat.md/runner-internals.md#Session snapshots and perturbation`
- `lat.md/tools.md#Dispatcher sessions`
- `lat.md/scheduler.md#Carry-over and resume`
- `README.md` (root)
