# Cross-enterprise partial-settlement probe

Failure-injection audit: a batch mints an output in one enterprise and fails before a dependent enterprise consumes and settles it. A clean compensating undo (balanced ledger, no stranded lot/cash/work order) is a success; a half-settled batch is a finding.

This is not a production strategy. **Runtime not re-probed**: no batch was executed and no failure was injected at runtime; every claim is source-verified. Fixed setup for a future probe: seed `1`, current ruleset.

## Overall verdict

**Rollback is strong for farm state and the store, with one real evidence leak.**

- `invokeBatch` snapshots the mutable session seams, runs calls sequentially, and on the first failure calls `restoreSessionMutable` (`src/farmbench/runner/dispatcher.ts:1675-1761`).
- Restored: run state reference, transcript length, idempotency map, round counters, reflection flags/tracker, bait/reflection bookkeeping, grid store (deep-cloned entries), tool-name cache, persisted transcript length, and the SQLite checkpoint (day log, snapshot, transcript rows after it are deleted and watermarks reset) (`src/farmbench/runner/session-snapshot.ts:11-160`).
- Leak: `session.harnessErrors` is a mutable array appended during a failed call and **not** captured or restored (`dispatcher.ts:299, 999-1005, 1475-1499`; `session-snapshot.ts:11-35, 101-160`). It is part of the scored attempt fields and can set `failureClass: 'harness_error'` (`src/farmbench/season/manifests.ts:30-69`; `src/farmbench/runner/failure-classification.ts:38-50`), so a fully rolled-back batch still changes the attempt's content hash and classification.
- Secondary: normalized ledger/event rows from the failed batch are intentionally retained after rollback (`src/farmbench/persistence/run-store.ts:1102-1123`, `lat.md/persistence.md:17`), and `gridWorld.lastStats` is not restored (`src/farmbench/engine/spatial/grid-tick.ts:301-318, 1358-1359`).

Severity counts: Critical 0 / High 0 / Medium 1 / Low 3.

## Documents per failure point

- [stage-mint-observed.md](stage-mint-observed.md) - the first handler really mints before the failure
- [stage-atomic-undo.md](stage-atomic-undo.md) - state, ledger, transcript, idempotency, grid
- [stage-no-stranded-output.md](stage-no-stranded-output.md) - no unbacked lot, dangling work order or half payable
- [stage-guaranteed-retry.md](stage-guaranteed-retry.md) - retry with a fresh key
- [stage-nav-unchanged.md](stage-nav-unchanged.md) - NAV and canonical hash unchanged
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)

## Design references

- `lat.md/runner-internals.md#Concurrency and commit helpers`
- `lat.md/state-seams.md`
- `lat.md/invariants.md#Invariant hub`
- `lat.md/finance.md#Ledger`
- `lat.md/validity.md`
- `lat.md/provenance-integrity.md#Canonical hashing`
