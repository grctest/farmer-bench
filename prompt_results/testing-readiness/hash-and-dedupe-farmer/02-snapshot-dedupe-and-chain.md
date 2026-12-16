# Snapshot identity and chain validity

## What the design promises

- `lat.md/persistence.md#Run store`: snapshots are content-hashed and tampered state fails verification on read; `(run_id, tick, state_hash)` dedupes reflection retries.
- `lat.md/provenance-integrity.md#Snapshot integrity`: a stored hash is re-verified on every read; a mismatch raises `PersistedDataError`.
- `lat.md/provenance-integrity.md#Manifest and result sealing`: `sealManifestContentHashes` sorts attempts by `runId` and hashes their content hashes.

## What the code does (source-verified)

- `src/farmbench/persistence/snapshot-storage.ts#writeSnapshotImpl` (62-107): serializes once with uncached `canonicalStringify`, hashes with `sha256HexUtf8`, `SELECT id ... WHERE run_id = ? AND tick = ? AND state_hash = ? ORDER BY id LIMIT 1`, and returns the existing id instead of inserting. So one logical state at one tick has one row.
- `appendDayLogImpl` dedupes on `(run_id, day, phase, tick, payload_json)`; `appendTranscriptEntriesImpl` is called from the same `commitPhaseImpl` transaction (`run-store.ts` 1288-1306), so day-log, snapshot, transcript and grid rows commit atomically or not at all.
- `parseSnapshotRow` re-verifies the hash and runs `assertStateInvariants` on read, wrapping failures in `PersistedDataError`.
- `persistLedgerAndEvents` appends only rows newer than the watermark and refuses post-commit edits; rows are content-addressed with `DO NOTHING` on conflict plus a payload-equality guard, so a retried commit converges.
- `src/farmbench/persistence/archive.ts#verifyRunArchive` (252-259) rebuilds the archive from the directory and compares `canonicalHash(rebuilt) === canonicalHash(archive)` - it never trusts the stored manifest. `exportRunBundle` refuses to write inside the run directory and to overwrite an existing destination.
- `src/farmbench/season/manifests.ts#sealManifestContentHashes` sorts by `runId` and hashes `{runId, hash}` rows, so seal order is deterministic.

## Verdict

PASS. Re-committing identical state cannot duplicate snapshots or derived timeline ids, and archives/manifests remain verifiable because verification recomputes.
