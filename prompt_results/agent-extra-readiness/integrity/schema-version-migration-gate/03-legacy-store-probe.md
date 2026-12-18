# Stage 3 — Legacy-store probe

**Prompt stage:** open a pre-v5 store; do forward migrations run to the latest version before any snapshot is read?

**Verdict: WORKS at the store boundary.** A writable open migrates every legacy version to 10 in per-version transactions before returning a handle; a read-only open refuses instead of reading. The operational gap is that no CLI path can perform that writable open on an existing run. Findings: [FB-SV-03](findings-and-fixes.md#fb-sv-03--medium-there-is-no-cli-path-that-migrates-an-existing-run-store-the-writable-branch-of-withsinglerun-has-zero-callers-and-legacy-runs-are-invisible-to-dashboard-recovery), [FB-SV-08](findings-and-fixes.md#fb-sv-08--low-migration-v3-persists-normalized-rows-from-unvalidated-snapshots-while-validation-only-happens-later-in-v5).

## Evidence traced

**Open path.** `src/farmbench/persistence/run-store.ts#openRunStore` (303-341): for a writable handle it runs `assertSupportedSchemaVersion(db)` (322) *before* `PRAGMA journal_mode = WAL` (323), then `migrate(db)` (325). For a read-only handle it calls `assertCurrentSchema(db)` (318), which requires `version === latest` and otherwise throws `run store schema N must be migrated to M before read-only access` (903-907). No store method is reachable before this returns.

**Forward-only table.** `migrate` (`run-store.ts`, 844-881) walks `MIGRATIONS` in order, skipping versions `<=` the starting version, and sets `PRAGMA user_version = index + 1` inside the same transaction as each migration's SQL. Special JS backfills:

- v3 (851-855): `backfillNormalizedRecords` (1094-1111) re-derives ledger/event/task/memory rows from snapshots.
- v5 (856-861): `backfillStateHashes` (1025-1049) computes `state_hash` for every NULL row after validating each state with `assertLegacyInvariants` (1052-1061).
- v8 (862-867): `backfillOpeningStates` (980-1018) blesses the earliest snapshot as `run_opening` only when it is tick 0.
- v10 (868-873): `backfillRowHashes` (1068-1091) digests every pre-existing ledger/event payload.

**Committed evidence (test sources, not executed here):**

- `tests/unit/persistence/migration-verification.test.ts` 255-292 builds stores at every version 1..9 by replaying the real migration SQL, opens them, asserts `readSchemaVersion() === LATEST_VERSION`, reads the run, and checks normalized rows and non-null ledger digests. Lines 294-323 do the same for v9 event/ledger evidence.
- Lines 325-348 open a tampered v4 store and assert the migration fails with `PersistedDataError('INVALID_PERSISTED_DATA')` and `user_version` stays 4 (the v5 transaction rolled back).
- `tests/unit/persistence/run-store.test.ts` 30-111 migrates an unversioned store and backfills rows; 113-280 does versions 1, 2 and 4; 295-317 asserts read-only access refuses to migrate a v1 store.

**Writable opens of existing stores.** `createManagedRun` (`run-manager.ts`, 67-167) always creates a fresh run directory; `SessionsManager.restore` (`_elysia/app/src/sessions/manager.ts`, 1689) is the only production writable open of an existing store, and it requires an already-registered session. All eight CLI callers of `withSingleRun` pass `{ readonly: true }` (`with-single-run.ts`, 42-44 is the dead writable branch).

## What works

- Migration is strictly forward, ordered, and transactional per version; the version is bumped in the same transaction as the schema change.
- Every pre-v5 snapshot gains a `state_hash` before the handle is returned, and the opening state is pinned separately at v8.
- A migration that encounters invalid legacy state aborts and leaves the recorded version at the last good one.
- A read-only consumer cannot see a half-migrated store: it either sees the exact latest version or an error.

## What is broken or missing for an AI agent / operator

- **No migration command for existing runs.** Old run directories are unreadable from the CLI (`verify-run`, `replay`, `report`, `timeline`, `archive`) and hidden from dashboard recovery. The error says "must be migrated" but the only migration path is resuming a session in the web app (FB-SV-03).
- **Validation happens after the v3 write.** `backfillNormalizedRecords` persists ledger/event/task rows from a snapshot without running invariants; v5 validates later in a separate transaction, so rows derived from an invalid snapshot can survive a failed migration (FB-SV-08).
- **The state-wide invariant hub is not applied to legacy rows until v5**, and the v3 transaction reads `state_json` directly rather than through the read gate (`parsePersistedState` only, no `assertStateInvariants`).

## Fixes

1. Add `farmbench migrate <dir>` (or a `--migrate` flag) that opens the run writable through `withSingleRun` and closes, giving the writable branch a caller (FB-SV-03).
2. Call `assertLegacyInvariants` in `backfillNormalizedRecords` before persisting, matching v5 (FB-SV-08).
3. Add a regression test that migrates a v4 store and then commits a new posting, asserting the watermark advances from zero correctly (FB-SV-11).
