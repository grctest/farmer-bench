# Stage 5 — Watermark gate

**Design claim.** `lat.md/persistence-formats.md#Snapshot storage module`: readers gate legacy behavior on `readSchemaVersion`, so a store below v5 rescans instead of trusting watermarks; prompt asks whether a legacy row can bypass the `>= 5` check.

**Source-verified implementation.** `src/farmbench/persistence/snapshot-storage.ts#persistLedgerAndEvents` (`:142-230`):
- `hasWatermarks = readSchemaVersion(db) >= 5` (`:149`);
- `watermarks = hasWatermarks ? readWatermarks(db, runId) : {postingCount: 0, eventCount: 0}` (`:150-152`) — legacy stores use a full scan from index 0;
- `hasRowHashes = readSchemaVersion(db) >= 10` (`:163`) chooses hashed vs unhashed INSERT/SELECT statements (`:164-183`);
- the watermark columns exist only from v5 (`migrations.ts:117-124`), so gating is required, not cosmetic.

**What works.** On a legacy (<5) store the code does not read non-existent columns; after migration, `user_version >= 5` enables the cursor. `truncateRunAfterImpl` resets watermarks to 0 (`run-store.ts:1060-1072`), which re-enters the full-scan branch's behavior on the next commit.

**What is broken/missing.** A row written at v3 (during `backfillNormalizedRecords`) keeps NULL `row_hash` after migration to v10: `migrations.ts:195-204` adds the column but never computes hashes, `parseHashedRow` treats NULL as "skip" (`snapshot-storage.ts:238-239`), and the conflict branch skips NULL comparison (`:196-198`). So a legacy row *does* bypass the tamper gate even though it cannot bypass the `>= 5` watermark gate. This is a migration completeness defect, not a checkpoint bypass.

**Fix.** In migration v10, recompute `row_hash` for every ledger/event row (call `backfillRowHashes(db)` from `migrate`'s v10 branch) and make `parseHashedRow` reject NULL at v10+.

**Evidence class:** source-verified. No runtime probe run.
