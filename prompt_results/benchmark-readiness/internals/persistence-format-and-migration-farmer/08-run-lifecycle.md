# Stage 8 — Run lifecycle

## Documented contract

`lat.md/persistence-formats.md#Run lifecycle helpers` and `lat.md/persistence.md#Manifests and archives` say `markRunFailed`/`finishRun` record outcomes idempotently and throw on a conflicting outcome; `inspectRun` opens a store read-only with no write methods; `createManagedRun` acquires the lock before opening the store and releases both on failure; `finishManagedRun`/`failManagedRun` write the score card; `reconcileManagedRunResult` rebuilds a score card; `writeRunManifest`/`verifyRunManifest` keep identity/hashes.

## What works

- `src/farmbench/persistence/run-manager.ts#inspectRun` returns `{store}` opened readonly; `markRunFailed`/`finishRun` are idempotent; `createManagedRun` orders lock + store open + rollback; `finishManagedRun`/`failManagedRun` write results.
- Tests: `tests/unit/persistence/run-manager.test.ts` and `run-manifest.test.ts` passed (concurrent writer refused, untampered verify, tampering rejected, provenance/fidelity fields).
- `src/farmbench/persistence/run-store.ts#scoreRunAtStop` and `readOpeningState` behave as documented (see stage 7 for the opening-mark mismatch).

## Broken or missing

- **Medium — process-kill recovery test fails.** `tests/unit/persistence/run-store.test.ts` → `recovers committed state after a process kill and scores the stop point`: the child output did not contain `"committed"` (received `""`). Needs triage — either the spawned recovery child no longer prints, or the test harness reads stdout after exit. The recovery logic itself (`openRunStore` read of committed state) is unchanged in this audit.
- The opening-mark mismatch from stage 7 also affects `scoreRunAtStop` resume/finalize paths.

## Fix

- Inspect the spawned child in the process-kill test (stdout capture/exit handling) and the `scoreRunAtStop` opening-mark computation; fix whichever side is stale and add a smaller in-process recovery assertion if the process spawn is inherently flaky.
