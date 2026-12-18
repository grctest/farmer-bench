# Stage 7 - Domain-validity gap: does a hash-valid but domain-invalid state still pass verification?

## Contract (docs)

- `lat.md/cli-and-operations.md#Verification depth`: "`assertStateInvariants` runs on the read state before archive and manifest verification, so a hash-valid but domain-invalid state fails verification rather than being reported as intact."
- `lat.md/persistence-formats.md#Persisted JSON`: reads re-validate; `parsePersistedState` checks the load-bearing shape; tamper detection is the stored hash; snapshot readers also apply `assertStateInvariants`.
- `lat.md/invariants.md#Invariant hub`: one fail-fast gate runs after each validated tick and on persisted reads; it validates but never repairs.
- `lat.md/validity.md#Publication gates`: V3 archive gate requires `checksumValid`, `requiredRecordsPresent` and `reportMatchesSavedScore`, plus an independent archive verifier.

## Code trace

| Verification surface | Domain invariants? | Evidence |
| --- | --- | --- |
| `verify-run` CLI | **Yes** | `src/farmbench/cli/commands/verify-run.ts#runVerifyRun` calls `assertStateInvariants(run.state)` (line 28) before `verifyRunManifest` (line 37) and `verifyRunArchiveManifest` (line 43) |
| `verifyRunManifest` | **Yes** | `run-manifest.ts` lines 113-124, before the hash comparison |
| Snapshot/frame reads | **Yes** | `snapshot-storage.ts#parseSnapshotRow` lines 353-358 |
| Opening-state reads | **Yes** | `readOpeningStateImpl` -> `parseSnapshotRow` (run-store.ts line 970) |
| `restoreRun` | **Yes** | `facade.ts` line 278 `assertStateInvariants(state)` |
| Dispatcher commits | **Yes** | `dispatcher.ts` lines 1620-1625 |
| Archive verification (`verifyRunArchive`, `verifyRunArchiveManifest`, bundle verify/import) | **No** - bytes only | `archive.ts` lines 228-259, 306-378 |
| Season publication manifest (`readSeasonManifest`, `readPublicationSeasonManifest`) | **No** - content hashes + archive bytes | `manifests.ts` lines 245-346 |
| Persisted score (`readRunScore` -> `parsePersistedScore`) | **No** - arithmetic only, no state | `persisted-json.ts` lines 191-226 |
| `reconcileManagedRunResult` | **No** - no replay | `run-manager.ts` lines 268-292 |
| Sealed result record (`verifySealedRunResultRecord`) | **No** - record fields only | `results.ts` lines 740-760 |

## What works

- The central suspicion for `verify-run` is **not** a defect: the CLI runs the full invariant hub on the read state before any hash or archive check, and `verifyRunManifest` repeats it defensively. A hash-valid but domain-invalid state cannot be reported as intact by `verify-run`.
- Snapshot reads and replay frames are invariant-checked on every read, so corrupted persisted state fails closed with `PersistedDataError('INVALID_PERSISTED_DATA')`.
- `restoreRun` and the dispatcher's commit boundary both run the hub.

## What is broken or missing

### F-11 (Medium) `reconcileManagedRunResult` republishes a persisted score without replay or seal

`src/farmbench/persistence/run-manager.ts#reconcileManagedRunResult` opens the store read-only, calls `readRunScore`, and writes a fresh result card with `createRunResultRecord` - no archive verification, no manifest verification, no state invariants, no engine replay. `parsePersistedScore` only checks safe integers and `profitCents === terminal - opening` (persisted-json.ts lines 191-226). A tampered but arithmetically consistent `run_score` row becomes a published card. The helper is exported through `src/farmbench/public/persistence.ts` but has no internal caller, so it is a public API an operator or external tool can invoke; the doc calls this "rebuilds a score card from persisted score without replay", so it is by design, but it is a verification bypass that can be mistaken for a verified restoration.

### F-12 (Medium) `verifyRunManifest` lets non-`TypeError` invariant failures escape

The invariant guard (run-manifest.ts lines 113-124) converts `TypeError` and `PersistedDataError('INVALID_PERSISTED_DATA')` to `false`, but rethrows everything else. The error model documents `RangeError` for out-of-domain values (`lat.md/error-model.md#Error taxonomy`), so a domain-invalid state can throw out of a function documented to return `boolean`. `runVerifyRun` catches it and exits 1, but the dashboard route and any library caller expecting a verdict get an exception. (The test `tests/unit/runner/manifest-reproducibility.test.ts` covers only a `TypeError` case - a clock-dimension mismatch.)

### F-04 (High, see [05-manifest-sealing.md](05-manifest-sealing.md))

The season publication path is the real domain-validity gap: `readPublicationSeasonManifest` accepts an attempt whose archive bytes verify but whose recorded `stateHash` and score are never checked against the archived state.

## Fix

- F-11: require `verifyRunManifest` and `verifyRunArchiveManifest` before reconciling, and either mark reconciled cards `excludedFromRanking`/`reconciled: true` or recompute the score from the stored opening/terminal states.
- F-12: catch every invariant failure into a typed result (e.g. `{ ok: false, reason }`) or wrap it as `PersistedDataError('INVALID_PERSISTED_DATA')`; callers should get one verdict shape regardless of the throw kind.
- F-04: cross-check `attempt.stateHash`/`archiveDigest`/score against the run directory inside `readSeasonManifest`.

## Evidence

| Claim | Citation |
| --- | --- |
| verify-run runs hub first | `src/farmbench/cli/commands/verify-run.ts#runVerifyRun` (lines 27-43) |
| Manifest hub guard | `src/farmbench/persistence/run-manifest.ts#verifyRunManifest` (lines 113-124) |
| Snapshot hub guard | `src/farmbench/persistence/snapshot-storage.ts#parseSnapshotRow` (lines 353-359) |
| Archive is bytes-only | `src/farmbench/persistence/archive.ts#verifyRunArchive` (lines 252-259) |
| Season seal is bytes-only | `src/farmbench/season/manifests.ts#readSeasonManifest` (lines 270-297) |
| Score parser arithmetic only | `src/farmbench/persistence/persisted-json.ts#parsePersistedScore` (lines 191-226) |
| Reconcile without replay | `src/farmbench/persistence/run-manager.ts#reconcileManagedRunResult` (lines 268-292) |
