# 8. Verify

## Contract
`runVerifyRun` and `runVerifyBundleCommand` check invariants plus row/state hash and manifest/archive integrity, returning typed mismatch codes (`lat.md/cli-and-operations.md#Verification depth`).

## Evidence
- Code: `src/farmbench/cli/commands/verify-run.ts#runVerifyRun` loads the catalog, calls `assertStateInvariants(run.state, { grainHandling })`, reads ledger/event/snapshot evidence (`readLedgerEvidence`, `readEventEvidence`, `readSnapshotStates`), then `verifyRunManifest` and `verifyRunArchiveManifest`; `PersistedDataError` codes are printed on catch.
- Command: `verify-run /tmp/fb-cli/run` → exit 0, `{ kind: verify_run, ok: true, archiveVerified: true, ledgerRows: 1, eventRows: 0, snapshotFrames: 1 }`.
- Command: tampered run (extra `extra.txt`) → exit 1, stderr `Run archive or state manifest verification failed.`.
- Command: missing dir → exit 1, `No run found.`, no directory created.
- Command: `verify-bundle /tmp/fb-cli/run.tar.gz` → exit 0, `{ kind: verify_bundle, ok: true, files: 2, rootHash: 2ab4b8e2... }`.

## What works
- Invariants are checked before archive/manifest verification; tamper is rejected with exit 1; read-only opens do not create a store.

## Gaps
- **P1**: archive/manifest verification failure collapses to the generic `Run archive or state manifest verification failed.`; the typed codes (`ROW_HASH_MISMATCH`, `STATE_HASH_MISMATCH`, archive mismatch) are not surfaced on that branch (only `PersistedDataError` branches print the code). An operator script cannot distinguish the failure cause.
- `verify-run` does not print whether invariants passed separately; it only fails closed.

## Fix
- Have `verifyRunManifest`/`verifyRunArchiveManifest` return a typed reason (or throw a typed error) and print the code in the failure branch; keep the generic message as fallback.

