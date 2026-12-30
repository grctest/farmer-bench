# 07 — Resume/carry-over residue

## Question

Do work-order carry-over fields inside `run.state` survive because `run` is
held by reference?

## Where the fields live

Work-order carry-over is part of `FarmState.workOrders`:
`pausedReason`, `pausedDay`, `pausedYearIndex`, `resumeConditions`,
`overdueDays`, `status` (`lat.md/scheduler.md#Carry-over and resume`;
`src/farmbench/engine/observe.ts` lines 5227–5237; `get_work_orders` returns the
full records). A batch that mutates these fields — `pause_work_order`,
`set_resume_conditions`, `resume_work_order`, `activate_work_order` — changes
`run.state`.

## What the snapshot does

`snapshotSessionMutable` stores `run: session.run` without cloning
(`src/farmbench/runner/session-snapshot.ts` line 71; probe confirms
`snapshotRunIsSameReference: true`). If state were mutated in place, those
carry-over fields would leak past a restore.

## What the probe shows

- `probes/probe-snapshot-restore.seed1.out`: after `start_work_order`
  (work orders `1`), `restoreSessionMutable` returns work orders to `0`
  (`workOrderStateRestored: true`).
- **Why:** the dispatcher never mutates `FarmState` in place; every handler
  returns a replacement state and the commit does
  `let nextRun = { ...session.run, state: nextState }` then
  `session.run = nextRun` (`src/farmbench/runner/dispatcher.ts` lines
  1663–1737). Restoring the old `run` reference therefore restores the old
  state. This matches `lat.md/design-decisions.md#Immutable state`.
- The suspicion in the prompt is **not confirmed as a live residue** for the
  dispatcher path on the current tree.

## Residual risk (medium/low)

- The capture is unguarded: nothing verifies the snapshot's state digest is
  unchanged on restore, so a future handler that mutates a nested object would
  silently corrupt the snapshot. `FARMBENCH_VERIFY_CACHE=1` freezes state only
  at `createRun`/`restoreRun` (`src/farmbench/engine/facade.ts#finalizeRun`).
- If a hidden in-place write happens inside an engine system during a batch, it
  would likewise bypass the reference capture.
- In practice the decisive problem is still F1: `restoreSessionMutable` is never
  called, so carry-over mutations from a failed batch are not rolled back at
  all. On the live path, carry-over fields do survive — not because of the
  reference, but because no restore runs.

## Fix

- If rollback is wired, add a digest check at restore time in debug/manifest
  mode (or deep-freeze state before the batch under
  `FARMBENCH_VERIFY_CACHE=1`) so the immutability assumption is enforced rather
  than assumed.
- Add a seed-1 test that mutates `set_resume_conditions` / `pause_work_order` in
  an early batch step, fails a later step, and asserts the carry-over fields
  revert.

## Status

- Evidence class: `source-verified` + `runtime-probed (dispatcher)`.
- Outcome: by-reference `run` is safe under the current immutable-state commit
  path (suspicion refuted); carry-over still leaks on the live failed-batch path
  because restore is never invoked. See findings F1, F4 in
  [findings-and-fixes.md](findings-and-fixes.md).

