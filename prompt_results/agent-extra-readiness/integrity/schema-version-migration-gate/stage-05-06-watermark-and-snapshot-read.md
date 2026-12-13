# Stages 5-6 - Watermark gate and snapshot read

Lens: is the v5 watermark gate crossed only after migration, can a legacy row bypass the
`>= 5` check, and does every read entry point call the migration/assert gate first?

## Stage 5 - Watermark gate

**What the code does.** `persistLedgerAndEvents`
(`src/farmbench/persistence/snapshot-storage.ts:143-190`) computes
`hasWatermarks = readSchemaVersion(db) >= 5` and falls back to a full scan with zero
watermarks when absent (`:147-153`). The rollback comment explains why a lower array length
rescans from zero (`:152-157`). The row-hash gate is the same pattern at `>= 10`
(`:161-183`).

**Can a legacy row bypass the check?** Only if a caller can reach these functions with a
pre-v5 database. Through `openRunStore` it cannot: writable opens migrate first, read-only
opens assert the exact current version (`run-store.ts:303-311`, `859-872`). A caller holding a
raw `Database` could, but `snapshot-storage` functions take the `db` that `RunStore` owns.

**Gap (SVM-05).** `RunStore.db` is exposed and handed to tools
(`run-store.ts:117`; `runner/dispatcher.ts:1466-1469`), so a tool could query rows directly
regardless of the gate. No current tool bypasses the typed API, so this is
defense-in-depth, not a live bypass.

**Verdict.** The watermark gate is schema-driven and not bypassable through the store API.

## Stage 6 - Snapshot read

**Entry points.**

- `readLatestSnapshotImpl` / `readSnapshotStates` (`run-store.ts:592-617`;
  `snapshot-storage.ts:353-...`) -> `parseSnapshotRow`.
- `parseSnapshotRow` (`snapshot-storage.ts:321-350`) recomputes the canonical hash and
  rejects `STATE_HASH_MISMATCH`, then runs `assertStateInvariants` and wraps failures as
  `INVALID_PERSISTED_DATA`. A NULL stored hash is accepted as legacy (v5 backfill fills it).
- `parseHashedRow` (`:234-255`) verifies ledger/event row digests, treating NULL as legacy.
- Every one of these is reached only through a handle from `openRunStore`, which has already
  migrated or asserted.

**Gap (SVM-03).** Migration v10 adds `row_hash` columns (`migrations.ts:195-205`) but
backfills nothing, so pre-v10 ledger/event rows stay NULL and `parseHashedRow` returns their
payload unverified forever (`snapshot-storage.ts:243-245`).

**Verdict.** Reads are gated and hash-checked; historical row evidence is weaker than the
schema implies.
