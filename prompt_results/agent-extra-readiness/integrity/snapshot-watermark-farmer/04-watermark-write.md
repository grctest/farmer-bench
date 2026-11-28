# Stage 4 — Watermark write

Is `writeWatermarks` atomic with the row append?

**What works (`source-verified`).** `writeWatermarks` (`snapshot-storage.ts:129-140`) issues `UPDATE run_meta SET posting_watermark = ?, event_watermark = ? WHERE run_id = ?`; `persistLedgerAndEvents` calls it at `:222-229` after the insert loops, and the whole path runs inside the `db.transaction` in `run-store.ts#commitPhaseImpl` (`:1150-1168`). Append and cursor advance cannot drift on a normal commit.

**What is broken/missing (`source-verified`).** The `UPDATE` result's `changes` count is not checked (`:135-139`): a missing `run_meta` row silently no-ops the cursor write while rows were appended. See F4.

**Fix.** Throw when `result.changes !== 1`. See F4 in `findings-and-fixes.md`.
