# Stage 4 — Watermark write

**Design claim.** `lat.md/persistence-formats.md#Snapshot storage module`: watermark writes are synchronized with the append so the cursor cannot drift.

**Source-verified implementation.** `src/farmbench/persistence/snapshot-storage.ts#writeWatermarks` (`:129-140`) executes
`UPDATE run_meta SET posting_watermark = ?, event_watermark = ? WHERE run_id = ?`. It is called once, at the end of `persistLedgerAndEvents` (`:222-229`), with `state.ledger.postings.length` and `state.events.length` — i.e. the cursor is set to the authoritative array length after all appends succeed. `persistLedgerAndEvents` is reached from `writeSnapshotImpl` (`:68`), which is invoked inside:
- `run-store.ts#createRun` transaction (`:322-339`);
- `run-store.ts#writeSnapshot` transaction (`:484-488`);
- `run-store.ts#commitPhaseImpl` transaction (`:1150-1168`).

Because `bun:sqlite`'s `db.transaction(...)` wraps all of them, a throw in the append loop (e.g. `ledger posting … changed after commit`, `:199`) prevents the watermark UPDATE from committing. There is no gap or double advance on the success path.

**What works.** Append + cursor write are atomic; the cursor equals committed array length; retries are idempotent via `ON CONFLICT DO NOTHING`.

**What is broken/missing.** In `nightly` snapshot mode, phases that skip `writeSnapshotImpl` skip `writeWatermarks` too (Stage 3). Since the state's ledger/event arrays may have grown during those phases, the stored cursor temporarily lags; the next snapshot-taking commit rescans from the old cursor, which is safe but O(n). Also, `writeWatermarks` blindly `UPDATE`s without checking `result.changes === 1`; a missing `run_meta` row would silently no-op the cursor write (the FK on `ledger.run_id` would normally prevent that, but the check is absent).

**Fix.** Move cursor advancement to every commit path, and assert `result.changes === 1` in `writeWatermarks`.

**Evidence class:** source-verified.
