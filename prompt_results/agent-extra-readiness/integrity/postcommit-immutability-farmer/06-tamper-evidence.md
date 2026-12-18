# Stage 6 — Tamper evidence

**Lens question:** when a stored row is altered, does integrity verification fail and block the
read, or is the change silently accepted / merely logged?

**Evidence label:** source-verified.

## Contract

- [[lat.md/persistence.md#Run store]]: "Verification happens on read, not on write alone: a
  changed state cannot match its stored digest, a changed ledger or event row cannot match its
  per-row hash."
- [[lat.md/provenance-integrity.md#Snapshot integrity]]: a mismatch raises `PersistedDataError`
  instead of returning suspect state.
- [[lat.md/validity.md#Publication gates]]: V3 ("Archive integrity") requires each archive to carry
  `checksumValid`, `requiredRecordsPresent` and `reportMatchesSavedScore`, and an independent
  verifier to match the submitted root.

## Implementation trace

| Evidence | Write digest | Read verification | Failure mode |
|---|---|---|---|
| `state_snapshot.state_json` | `snapshot-storage.ts:72–73` plain SHA-256 | `parseSnapshotRow:345–352` | `STATE_HASH_MISMATCH` (unless hash NULL) |
| `state_snapshot` invariants | — | `parseSnapshotRow:353–358` | `INVALID_PERSISTED_DATA` |
| `ledger.payload_json` | `snapshot-storage.ts:185–189` | `parseHashedRow:238–258` via `readLedgerRows` | `ROW_HASH_MISMATCH` |
| `events.payload_json` | `snapshot-storage.ts:204–208` | `parseHashedRow` via `readEventRows` / `readEventEvidenceWithSeqImpl` | `ROW_HASH_MISMATCH` |
| `run_opening` | `run-store.ts:944–956` | `readOpeningStateImpl` → `parseSnapshotRow` | `STATE_HASH_MISMATCH` / `INVALID_PERSISTED_DATA` |
| `grid_snapshot.record_json` | `grid-snapshots.ts:52–64` | `readLatestGridSnapshots:106–111` | `INVALID_PERSISTED_DATA` |
| `archive.json` tree | `archive.ts:139–160` | `verifyRunArchive:252–259` | boolean false → CLI exit 1 |
| `manifest.json` | `run-manifest.ts:83–104` | `verifyRunManifest:107–149` | boolean false → CLI exit 1 |

`verify-run` (`src/farmbench/cli/commands/verify-run.ts:9–68`) reads the latest snapshot (state
hash + invariant hub), verifies the manifest against it, then verifies the archive manifest.

## What works

- Ledger and event row tampering with a stale digest **blocks** the read with
  `PersistedDataError('ROW_HASH_MISMATCH')`; the unit suite pins it
  (`tests/unit/p0-canonical-persistence.test.ts:185–226`).
- Snapshot tampering with a stale digest blocks the read with `STATE_HASH_MISMATCH`
  (`integrity.test.ts:62–96`).
- Integrity failures are thrown, never logged-and-ignored, on these paths.
- The archive root is recomputed from the directory rather than trusted (`verifyRunArchive`), the
  WAL is folded before hashing (`archive.ts:120–135`), and size limits fail closed.
- `run_opening.state_hash` is NOT NULL and its read path verifies + invariant-checks, protecting
  the scoring baseline.
- Migration v10 backfills every historical row digest inside the same transaction as the column
  addition (`run-store.ts:1068–1091`), so a NULL digest afterwards is tampering by construction.

## What is broken or missing

1. **Null `state_hash` bypasses the state check** (F1). A row whose hash column is nulled is
   accepted after invariants, and `parseSnapshotRow` even reports the recomputed value as
   `stateHash`, so downstream evidence looks verified.
2. **Metadata columns are outside every digest** (F4): `state_snapshot.tick/year_index/day/phase`,
   `ledger.tick`, `events.start_tick`, `ledger.posting_id`, `events.event_id`,
   `grid_snapshot.field_id/seed`. An edit to any of these passes verification.
3. **No reconciliation between the two copies of the ledger/events** (F3). The snapshot state and
   the normalized tables are verified independently; disagreement is not an error anywhere.
4. **Day logs, transcripts, provider turns and the stored score have no per-row digest** (F12).
   `listDayLogs` returns `payload_json` and `timeline` decodes it without a hash check
   (`run-store.ts:803–826`, `cli/commands/timeline.ts`). Only the archive root covers them, and
   `timeline`/`replay` do not verify the archive first.
5. **The outer seal is rewritable** (F10): `archive-run` can replace `manifest.json` and
   `archive.json` with a fresh seal after a store edit. The season manifest's `archiveSeal` is the
   remaining backstop, and it exists only for season-managed attempts.
6. **Residual limitation, not a bug:** the digests are unkeyed SHA-256 with no signature or chain
   between snapshots. An attacker who can rewrite both the payload and its digest (and re-seal the
   archive) is not detectable by these mechanisms; only the season-level seal or an external
   commitment resists that. The docs call the system tamper-evident, not tamper-proof, so this is
   recorded for scope rather than as a finding.

## Fix

- Fail closed on NULL `state_hash`/`row_hash` for any schema ≥ 5 and make the columns NOT NULL
  (F1).
- Bind every persisted column to the digest, or derive and assert the columns from the payload on
  read (F4).
- Reconcile normalized rows against the newest snapshot on read (F3).
- Add `payload_hash` to day_log/transcript/run_score and verify it in their readers (F12).
- Make run seals exclusive or require an explicit re-seal (F10).
- Keep the two hash families explicitly named and typed so evidence cannot compare them by
  accident (F2).
