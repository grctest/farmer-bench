# Findings and fixes

Severity-ranked, all source-verified (no runtime probe; the Bun runtime is not installed here).

## F1 — MEDIUM: the run object is snapshotted by reference

- Where: `src/farmbench/runner/session-snapshot.ts#snapshotSessionMutable` stores `run: session.run` and `restoreSessionMutable` reassigns it (lines 88, 118).
- Why it matters: rollback correctness depends on every writer replacing `FarmState` immutably. The engine's contract says so, and `FARMBENCH_VERIFY_CACHE=1` deep-freezes runs to catch violations, but in the default mode a single in-place mutation would persist through the rollback with no detection.
- Fix: capture `session.run` together with its `stateHash` and assert it on restore (cheap), or deep-freeze/clone the run when the verification flag is on; keep the reference fast path otherwise.

## F2 — LOW: rollup cache restore clears entries but not version state

- Where: `restoreSessionMutable` calls `session.gridWorld.rollupCache.entries.clear()` (line ~158).
- Why it matters: entries are the only memo, so a clear is sufficient today; a future cache field would silently survive.
- Fix: add a `reset()` on the rollup cache that clears every mutable field and call it from restore.

## F3 — MEDIUM: durable ledger/event rows from a failed batch survive the rollback

- Where: `src/farmbench/persistence/run-store.ts#truncateRunAfterImpl` deletes day logs/snapshots/tasks/memory/grid/transcript but not `ledger`/`events`, and resets watermarks to 0 (lines 1173–1220); documented on `RunStore.truncateRunAfter`.
- Why it matters: after a rollback the store's ledger/event history is a superset of the restored state, so replay/audit consumers that read the tables can observe postings and events from a batch that never committed to state. Re-committing the same deterministic actions is idempotent, but a divergent retry with the same posting id throws "changed after commit".
- Fix: tag rows with the snapshot/branch they belong to and have replay read only the committed prefix, or delete rows past the checkpoint when no other branch references them; at minimum publish the rollback boundary in the replay readout.

## F4 — LOW: two contending sessions on one run is not a supported model
- Where: `src/farmbench/persistence/run-directory.ts#acquireRunLock` gives one writer per run; `src/farmbench/runner/semaphore.ts#ProviderSemaphore` bounds concurrency across separate attempts, not shared state.
- Fix: document that the concurrency contract is per-attempt with separate run directories (the probe premise should not be read as multi-writer state).

## Verdict

The in-memory rollback is complete and deliberately monotonic where it must be, on a deep-cloned grid. The durable evidence tables are not rolled back, and the run reference relies on immutability.
