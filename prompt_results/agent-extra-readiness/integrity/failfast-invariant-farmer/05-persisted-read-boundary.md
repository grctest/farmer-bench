# Stage 5 — Persisted read boundary

Question: does a reloaded snapshot get checked before the agent can act on it?

## What works

- `src/farmbench/persistence/snapshot-storage.ts#parseSnapshotRow` decodes the stored JSON, recomputes the canonical hash and rejects a mismatch with `STATE_HASH_MISMATCH`, then runs `assertStateInvariants` and wraps failures in `PersistedDataError` (source-verified, lines ~340–360).
- `src/farmbench/persistence/run-store.ts` runs the hub over legacy snapshots during migration (`assertLegacyInvariants`), and `src/farmbench/engine/facade.ts#restoreRun` re-validates a restored run and refuses a catalog-hash mismatch.

## What is broken or missing

- Nothing; a tampered or domain-invalid snapshot fails before use.

## Evidence

- Source-verified: `snapshot-storage.ts` lines 330–360; `run-store.ts` lines 1035–1065; `facade.ts#restoreRun`.
