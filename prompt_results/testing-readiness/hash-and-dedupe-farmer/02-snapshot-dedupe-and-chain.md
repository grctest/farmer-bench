# Path 2 — Snapshot identity, dedupe and chain validity

## Scope

1. A `(run_id, tick, state_hash)` row must be unique.
2. Archives and manifests must remain verifiable after a deduplicated commit.

## Design basis

- `lat.md/persistence.md#Canonical state and persistence` — snapshot writes deduplicate
  `(run_id, tick, state_hash)` in `writeSnapshotImpl`; a `SELECT` reuses an existing row because
  reflection resolution and retries may re-commit identical state at the same tick.
- `lat.md/persistence.md#Run store` — `commitPhase` writes day-log, snapshot, transcript and
  grid rows in one transaction; `truncateRunAfter` keeps content-addressed ledger/event rows.
- `lat.md/provenance-integrity.md#Snapshot integrity` — snapshots store `state_hash` and
  re-verify it on every read; `parseSnapshotRow` raises `PersistedDataError`.
- `lat.md/provenance-integrity.md#Manifest and result sealing` — `sealManifestContentHashes`
  sorts attempts by `runId` and seals their content hashes.
- `lat.md/provenance-integrity.md#Archive roots` — the archive root is a canonical hash over
  path-sorted `{path, size, hash}` entries; `verifyRunArchive` rebuilds and compares.

## Source anchors (`source-verified`)

- `src/farmbench/persistence/snapshot-storage.ts#writeSnapshotImpl` (line 62): canonicalizes
  once, computes raw `sha256HexUtf8(stateJson)`, then
  `SELECT id FROM state_snapshot WHERE run_id = ? AND tick = ? AND state_hash = ? ORDER BY id LIMIT 1`
  and returns the existing id when present. Both stored JSON and digest come from one
  serialization, so an in-place mutation cannot reuse a stale digest.
- `src/farmbench/persistence/run-store.ts#commitPhaseImpl` (line 1408): runs
  `appendDayLogImpl` (dedupes on `run_id, day, phase, tick, payload_json`),
  `writeSnapshotImpl`, transcript append and `pruneSnapshots` inside one transaction.
- `src/farmbench/persistence/migrations.ts` v10 (lines 193-199): creates
  `idx_state_snapshot_dedup ON state_snapshot (run_id, tick, state_hash)` and
  `idx_day_log_dedup` as **plain, non-unique** indexes.
- `src/farmbench/persistence/snapshot-storage.ts#parseSnapshotRow` (line 354): recomputes
  `sha256HexUtf8(canonicalStringify(state))`; a null/mismatched digest raises
  `PersistedDataError('STATE_HASH_MISMATCH')`, and invariant failures raise
  `INVALID_PERSISTED_DATA`.
- `src/farmbench/persistence/archive.ts#verifyRunArchive` (line 253):
  `canonicalHash(await buildRunArchive(...)) === canonicalHash(archive)`.
- `src/farmbench/season/manifests.ts#sealManifestContentHashes` (line 111): sorts attempts
  by `runId` and canonical-hashes `{runId, hash}` rows.

## Observed state changes (`runtime-probed`, seed 1)

| Scenario | Result |
|---|---|
| Two identical `commitPhase` calls at tick 5 | both returned snapshot id `2` |
| Snapshot rows at tick 5 | `1` |
| Day-log rows after retry | `1` |
| `idx_state_snapshot_dedup` SQL | `CREATE INDEX ...` — **not** `UNIQUE` |
| Direct raw `INSERT` duplicating the same `(run_id=probe-dedupe, tick=5, state_hash)` | accepted; count became `2` |
| Managed run: deduplicated commit + `writeRunManifest` + `writeRunArchiveManifest` | `verifyRunManifest = true`, `verifyRunArchiveManifest = true` |
| `sealManifestContentHashes` over attempt pairs in reversed order | identical digest |
| Session `invokeTool('end_phase')` then retry commit | `ok: true`; post-tick state committed at completed tick `0`; tick-0 row count stayed `1` |

## Rejection codes observed / defined

- `CanonicalCacheMutationError` (`CANONICAL_CACHE_MUTATION`) — only observed on the cache
  verification path (see path 1), not raised by a normal dedupe commit.
- `STATE_HASH_MISMATCH`, `ROW_HASH_MISMATCH`, `INVALID_PERSISTED_DATA` — defined in
  `src/farmbench/persistence/persisted-json.ts` and thrown by `parseSnapshotRow` /
  `parseHashedRow` on tampered snapshots or ledger/event rows (not triggered by a
  deduplicated commit).

## Score effects

None: a deduplicated commit returns the existing snapshot id, so scoring reads the same
opening/terminal frames. The probe observed no row duplication through the documented
commit path and no change to the state hash or NAV.

## Verdict for this path

- Dedupe through the documented commit paths: **pass**.
- Freshness of the stored digest after in-place mutation: **pass** (one
  `canonicalStringify` feeds both JSON and SHA-256).
- Database-level uniqueness of `(run_id, tick, state_hash)`: **finding F-01** — the unique
  identity is enforced only by the application-side `SELECT`-then-`INSERT`, not by the
  schema, so a concurrent/second writer can create a duplicate row.

