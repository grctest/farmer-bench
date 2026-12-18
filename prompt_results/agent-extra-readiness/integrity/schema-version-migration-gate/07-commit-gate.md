# Stage 7 — Commit gate

**Prompt stage:** trace committing a session phase; does a legacy or future store block the commit?

**Verdict: WORKS for the store-version gate.** A commit can only happen through a handle that `openRunStore` already migrated (legacy) or refused (future). The residual gap is that the commit primitive itself does not re-assert the state schema or invariants. Finding: [FB-SV-10](findings-and-fixes.md#fb-sv-10--low-the-commit-path-does-not-assert-state-invariants-or-the-state-schemaversion-unlike-every-read-path); related: [FB-SV-11](findings-and-fixes.md#fb-sv-11--low-committed-tests-do-not-cover-the-null-hash-bypass-a-commit-after-legacy-migration-or-a-readcommit-attempt-against-a-future-store).

## Evidence traced

**Agent commit path.**

1. `end_phase` tool call → `src/farmbench/runner/dispatcher.ts#invokeToolCore`, which runs `assertStateInvariants(nextState)` (1618-1639) before the result is accepted.
2. `endPhase` (`engine/facade.ts`) advances the tick.
3. `src/farmbench/runner/phase-advance.ts#commitSessionPhase` calls (162-174) → `src/farmbench/runner/session-commit.ts#commitSessionPhase` (77-110) → `session.persistence.store.commitPhase(...)` (87-96).
4. `src/farmbench/persistence/run-store.ts#commitPhase` (513-536) → `commitPhaseImpl` (1275-1307):

```ts
return db.transaction(() => {
  const dayLogId = appendDayLogImpl(...);
  const snapshotId = takeSnapshot ? writeSnapshotImpl(db, runId, state, ...) : null;
  const transcriptId = ...;
  pruneSnapshots(db, runId, snapshotRetention);
  return { dayLogId, snapshotId, transcriptId };
})();
```

`writeSnapshotImpl` (`snapshot-storage.ts`, 62-107) persists ledger/events through `persistLedgerAndEvents`, inserts the snapshot, and writes the task/memory/grid rows in the same transaction.

**Where the handle came from.** In the 365-day season, `season/attempt.ts#executeAttempt` opens the run with `createManagedRun` (497-509 → `run-manager.ts`, 67-167 → `openRunStore` writable at 79). A fresh run directory starts at version 0 and is migrated to 10 before the handle exists. The Elysia resume path (`manager.ts#restore`, 1689) opens an existing store writable, which also migrates first. A future store throws in `openRunStore` (stage 4) and never yields a handle; a legacy store is migrated (stage 3).

**Read-only handles cannot commit.** `RunStoreReader` is a `Pick<...>` of read methods (`run-store.ts`, 244-265) that excludes `commitPhase`/`writeSnapshot`; the underlying SQLite connection is opened `{ readonly: true }`, so even a cast cannot write.

**Transactionality.** `tests/unit/persistence/run-store.test.ts` 451-614 installs a trigger that aborts an event insert, asserts `commitPhase` throws, and verifies the day log, ledger and snapshot rows all rolled back. `tests/unit/persistence/integrity.test.ts` 184-242 asserts that watermarks track state lengths across repeated commits.

## What works

- A legacy store cannot be committed to in its legacy shape: the writable open migrates it first, and a read-only open cannot commit at all.
- A future store cannot be committed to: no handle is produced.
- The commit is one SQLite transaction covering day log, snapshot, transcript, grid and prunes.
- Watermarks advance only after all inserts in the transaction succeed, and are reset on rollback (`truncateRunAfterImpl`, 1198-1210).

## What is broken or missing

- `writeSnapshotImpl` does not assert `state.schemaVersion` or run `assertStateInvariants`, although its read counterpart does. The dispatcher covers the agent path, but the public `RunStore` API (`openRunStore` is exported from `public/persistence.ts`) allows a direct `writeSnapshot`/`commitPhase` of an invalid or future-schema state; the row is written and only fails later on read (FB-SV-10).
- No test commits after migrating a legacy store, so the first-commit watermark path on a migrated store is unverified (FB-SV-11).

## Fixes

1. Call `assertStateInvariants(state)` at the top of `writeSnapshotImpl` and wrap failures in `PersistedDataError('INVALID_PERSISTED_DATA', ...)` (FB-SV-10).
2. Add a migrate-then-commit regression test (FB-SV-11).
3. Optionally assert `readSchemaVersion(db) === MIGRATIONS.at(-1)?.version` at the start of `commitPhaseImpl` as a defense-in-depth check that the handle is current.
