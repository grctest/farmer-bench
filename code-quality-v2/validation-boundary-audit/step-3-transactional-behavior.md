# Step 3 — Verify transactional behavior

Requirement (prompt §3.3): a rejected tool call or batch must leave no
half-applied mutation; the dispatcher must roll back cleanly.

## 3.1 Rejections happen before mutation

`invokeToolCore` applies all validation gates before invoking a handler:
call-id length (`:830-837`), serializability and 64 KiB arg cap (`:905-934`),
unknown tool (`:936-964`), policy/dry-run/undefined gates (`:966-1012`), phase /
prerequisite / bankruptcy / availability / failure-lock gates (`:1014-1152`),
shape + schema (`:1154-1179`). Handler invocation is at `:1384-1389`. The
"boundary validation" comment at `:1154-1155` matches the code: a malformed
call cannot reach a handler, so it cannot mutate state.

The main state update is functional: `nextState = result.state` at
`dispatcher.ts:1439`, `nextRun = { ...session.run, state: nextState }` at
`:1459`, committed at `:1511`. A handler throw (`:1390-1407`) is caught and
turned into a rejection envelope before any of these assignments, so the main
`FarmState` is untouched.

Engine-side defense: `assertStateInvariants` runs on tick/facade paths
(`engine/tick.ts:103`, `engine/facade.ts:187,247,309`,
`engine/scheduler/index.ts:837`) and on snapshot reads
(`persistence/snapshot-storage.ts:344`).

## 3.2 Batch rollback

`invokeBatch` (`dispatcher.ts:1557-1648`):

1. Pre-flight guards return single retriable envelopes without charging a
   round or mutating: oversized batch → `BATCH_TOO_LARGE` (`:1561-1570`),
   misplaced `end_phase`/`end_day` → `PHASE_ADVANCEMENT_NOT_FINAL`
   (`:1571-1585`).
2. `snapshotSessionMutable(session)` captures every mutable seam
   (`:1586-1588`; `session-snapshot.ts:67-99`): run reference, bait, round
   counters/maps, reflection state/tracker, failure counts, locked calls,
   idempotency map, transcript lengths, a deep clone of `gridWorld.store`
   (`cloneGridStore:55-63`, `cloneGridEntry:38-52` preserving `DirtyChunks`
   prototype), reflection resolution, tool-name cache, and the store checkpoint.
3. Calls execute with `countRound=false` (`:1596-1604`). On the first failed
   result, `restoreSessionMutable(session, snapshot)` runs and the loop breaks
   (`:1605-1617`). Restore (`:102-160`) resets memory fields, clears the grid
   store and rebuilds it from the clone (`:141-144`), clears the rollup cache
   (`:147`), and truncates persisted rows back to the checkpoint via
   `truncateRunAfter` (`:151-159`) — which also removes day-logs, snapshots,
   ledger/events, tasks/memory and transcript tail (comment at `:1614-1616`).
   Guard counters/locks are deliberately monotonic across rollback
   (`:122-134`) so the 3-strike lock still fires.
4. Successful batches charge exactly one round (`:1620-1625`) and may close the
   phase (`:1626-1628`). Rejected results are not written into the idempotency
   cache (`:1643-1645`).

`tests/unit/runner/invoke-batch-rollback.test.ts:17-59` asserts a failed batch
restores clock ticks, transcript length, day-log count and snapshot count;
`:61-105` asserts the grid world remains usable after rollback.

## 3.3 Remaining transactional gaps

- **F-07 — `harnessErrors` not snapshotted.** `SessionMutableSnapshot`
  (`session-snapshot.ts:11-35`) and `restoreSessionMutable` (`:102-160`) omit
  `session.harnessErrors`. The handler-catch path pushes a fault at
  `dispatcher.ts:1391-1394` before returning a rejection envelope. A batch that
  is fully rolled back can therefore leave duplicate harness-fault evidence in
  attempt telemetry, and a retry can add more. Harness errors are attempt
  diagnostics rather than engine state, so determinism is unaffected; the gap
  is "no partial state" across *all* mutable seams.
- **F-08 — single-call invocation has no explicit seam rollback.**
  `invokeToolInternal` (`:823-869`) does not snapshot the session; only the
  batch path does. Because handlers are functionally pure over `FarmState` and
  mutation tools appear to return new state, no handler was proven to mutate a
  context seam (`gridWorld`, `rollupCache`) and then throw. This is a latent
  risk, not a demonstrated defect. The prior audit's F-05 remains open in the
  current code.
- **F-09 — migration-time persisted reads** use `parsePersistedState` without
  `assertStateInvariants` (`run-store.ts:916-922,945-948,967-972`). These are
  writes derived from persisted input; a shape-valid/invariant-invalid state can
  be re-hashed and re-normalized during migration before any replay read applies
  the invariant gate in `parseSnapshotRow`.

## 3.4 Verdict

"Rejected call ⇒ no handler mutation" holds. Batch rollback covers all
engine-state seams with verified tests. The two low-severity gaps above are
about attempt-evidence and migration seams, not about tool mutations reaching
engine state.
