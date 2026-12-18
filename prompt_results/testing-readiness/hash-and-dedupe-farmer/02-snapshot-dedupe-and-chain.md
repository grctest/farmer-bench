# 02 - Snapshot identity and chain validity

Prompt requirements: a `(run_id, tick, state_hash)` row must be unique, and archives/manifests must stay verifiable after a deduplicated commit (`lat.md/persistence.md#Run store`, `lat.md/provenance-integrity.md#Snapshot integrity`).

## Snapshot dedupe (source-verified + runtime-probed)

- `src/farmbench/persistence/snapshot-storage.ts#writeSnapshotImpl` (62-107) serializes once with uncached `canonicalStringify`, hashes with `sha256HexUtf8`, then selects `(run_id, tick, state_hash)` (77-82) and returns the existing id instead of inserting.
- `src/farmbench/persistence/migrations.ts` (198) creates a unique index on `state_snapshot (run_id, tick, state_hash)`, so the dedupe is backed by the database, not only by the SELECT.
- The comment at 69-71 states the reason: reflection resolution and retries can re-commit identical state at the same tick.

Runtime probe (seed 1, one-day state, same tick committed twice): `sameStateReusesRow: true`; after an in-place mutation the third commit produced a new row (`mutatedStateGetsNewRow: true`), `snapshotRows: 2`, `distinctHashes: 2`.

## Day-log and ledger/event dedupe (source-verified)

- `src/farmbench/persistence/run-store.ts#appendDayLogImpl` (1310-1333) looks up `(run_id, day, phase, tick, payload_json)` and reuses the row; probe: `dayLogRows: 1`, `dayLogDeduped: true`.
- `src/farmbench/persistence/snapshot-storage.ts#persistLedgerAndEvents` (142-180) inserts with `ON CONFLICT (run_id, posting_id) DO NOTHING` / `ON CONFLICT (run_id, event_id) DO NOTHING`, so a re-commit converges instead of duplicating.
- Transcript slices are appended only from `persistedTranscriptLength` in `src/farmbench/runner/session-commit.ts#commitSessionPhase`, so a second phase end does not re-append the same entries.

## Chain validity (source-verified)

- `src/farmbench/persistence/archive.ts#verifyRunArchive` (252-259) rebuilds the archive tree with `buildRunArchive` and compares canonical hashes; it never trusts the stored manifest. `writeRunArchiveManifest` (214-225) writes after building.
- `src/farmbench/season/manifests.ts#sealManifestContentHashes` (106-119) sorts attempts by `runId` before hashing, so insertion order cannot change the seal; `createSeasonManifestBundle` (122-157) omits the seal when any content hash is missing.
- `src/farmbench/persistence/run-manifest.ts` (145) re-checks `manifest.stateHash === canonicalHash(state)` on read.

No chain finding: the sampled verification paths re-derive from bytes. Archive verification was source-verified, not runtime re-probed (a full archive write/verify is outside the cheap-probe budget).
