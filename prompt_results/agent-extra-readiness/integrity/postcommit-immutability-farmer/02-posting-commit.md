# Stage 2 — Posting commit

`lat.md/persistence-formats.md#Snapshot storage module` says `persistLedgerAndEvents` appends only records newer than the watermark and rejects post-commit edits.

**What works (`source-verified`).** `src/farmbench/persistence/snapshot-storage.ts#persistLedgerAndEvents` (`:142-230`) is called by `writeSnapshotImpl` (`:68`) and only there; `writeSnapshotImpl` is reached from `commitPhaseImpl` (`run-store.ts:1159-1161`, inside one `db.transaction` at `:1150`). Each posting is canonicalized, hashed (`payloadHash = sha256HexUtf8(payload)`, `:185-186`) and inserted with `ON CONFLICT (run_id, posting_id) DO NOTHING` (`:164-168`). The watermark is advanced only at `:222-229`, inside the same transaction that writes the snapshot row.

**What is broken/missing (`source-verified`).** Migration v10 (`migrations.ts:192-204`) adds `row_hash` columns but does not backfill them; rows backfilled at v3 via `persistLedgerAndEvents` (`run-store.ts:956-972`) were written while `hasRowHashes === false` (`snapshot-storage.ts:163`), leaving NULL digests. See F1.

**Fix.** Add `backfillRowHashes(db)` to the v10 branch of `run-store.ts#migrate` (`:836-840`) and reject NULL digests at `schemaVersion >= 10`. See F1 in `findings-and-fixes.md`.
