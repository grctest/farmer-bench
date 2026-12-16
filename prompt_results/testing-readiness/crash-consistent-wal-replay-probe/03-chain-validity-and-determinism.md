# Chain validity and determinism

## What the design promises

- `lat.md/provenance-integrity.md#Snapshot integrity`: snapshots store a state hash and re-verify it on every read; a mismatch raises `PersistedDataError`.
- `lat.md/persistence.md#Manifests and archives`: the manifest stores `canonicalHash(state)`, the catalog hash and run-mode provenance; `verifyRunManifest` re-checks them.

## What the code does (source-verified)

- `src/farmbench/persistence/run-store.ts` reads snapshots through `parseSnapshotRow`, which re-hashes and runs `assertStateInvariants`, wrapping failures in `PersistedDataError`.
- Ledger/event rows are read through `parseHashedRow`; a stored digest that disagrees with the decoded payload throws `ROW_HASH_MISMATCH`.
- `src/farmbench/persistence/run-manifest.ts#verifyRunManifest` recomputes `canonicalHash(state)`, compares `catalogHash`, `runId`, and the persisted ruleset/difficulty/observability/perturbation fields; missing/malformed JSON returns false, hash mismatches surface as errors.
- `src/farmbench/persistence/archive.ts#verifyRunArchive` rebuilds the archive and compares canonical hashes; `#buildRunArchive` checkpoints the WAL first so committed rows are in the main file.
- Determinism: `src/farmbench/core/canonical.ts#canonicalHash` is a pure function of state, and the engine's RNG is stateless and seed-addressed (`core/rng.ts#uniform`), so a fresh run on the same seed reproduces the recovered state.

## Caveat: unchecked WAL checkpoint

`checkpointSqlite` (archive.ts 116-135) executes `PRAGMA wal_checkpoint(TRUNCATE)` but ignores its return row (which reports whether the checkpoint completed or was `busy`). Archives deliberately exclude `run.sqlite-wal`. If the checkpoint is blocked (an open reader/writer), the archive can omit committed rows while still verifying against itself (it hashes what it finds).

## Verdict

PASS for verification-on-read and replay determinism; the pre-archive checkpoint should assert completion (F3).
