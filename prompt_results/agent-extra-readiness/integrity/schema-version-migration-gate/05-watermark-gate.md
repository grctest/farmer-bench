# Stage 5 — Watermark gate

Is the v5 watermark gate crossed only after migration?

**What works (`source-verified`).** `persistLedgerAndEvents` uses `readSchemaVersion(db) >= 5` to decide whether to consult watermarks (`snapshot-storage.ts:149-152`) and `>= 10` to decide row hashes (`:163`). `migrate` sets v5 together with the column additions and hash backfill before any handle is returned (`run-store.ts:824-829`). A legacy row cannot bypass the `>= 5` check on the append path.

**What is broken/missing (`source-verified`).** Rows backfilled at v3 through `persistLedgerAndEvents` (`run-store.ts:956-972`) were written while `hasRowHashes === false`, leaving NULL `row_hash` (`snapshot-storage.ts:238-239` skips NULL on read). A legacy row can therefore bypass the digest gate even after migration to v10. See F2.

**Fix.** Backfill row hashes in the v10 branch and reject NULL digests at v10+. See F2 in `findings-and-fixes.md`.
