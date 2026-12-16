# Stage 4 — Watermark write

Question: trace `writeWatermarks`; is it atomic with the row append so no gap or double advance occurs?

## What works

- `src/farmbench/persistence/snapshot-storage.ts#writeWatermarks` updates `run_meta` with the current ledger/event lengths (source-verified, lines 128–140), and it is called at the end of `persistLedgerAndEvents` - which itself runs inside `commitPhaseImpl`'s transaction (Stage 3).
- A crash before the transaction commits leaves both rows and watermark untouched; a crash after commits both. There is no window where the cursor is ahead of the rows.

## What is broken or missing

- `writeWatermarks` is exported and could be called outside a transaction by a future caller (F1). Today the only caller is inside the commit.

## Evidence

- Source-verified: `snapshot-storage.ts` lines 128–140, 218–225; `run-store.ts` lines 1288–1306.
