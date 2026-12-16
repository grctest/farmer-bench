# Stage 6 — Tamper evidence

Question: check that an altered row fails integrity verification rather than being silently accepted.

## What works

- On read, `parseHashedRow` throws `PersistedDataError('ROW_HASH_MISMATCH')` for a changed payload or a lost digest; `parseSnapshotRow` throws `STATE_HASH_MISMATCH` for altered state. Both are thrown, not logged (source-verified).
- The archive manifest layer independently hashes the artifact tree (`src/farmbench/persistence/archive.ts#verifyRunArchiveManifest`/`#verifyRunBundle`), so a modified `run.sqlite` also fails archive verification.
- `verify-run` re-verifies manifest and archive, failing with exit 1.

## What is broken or missing

- An attacker with write access could rewrite both the payload and `row_hash`; the archive root (stored outside the run directory in the manifest/bundle) is the cross-check that catches that. That separation exists (`archive.json` is excluded from its own tree and re-verified), so the chain is sound.

## Evidence

- Source-verified: `snapshot-storage.ts`; `archive.ts#verifyRunArchive`.
