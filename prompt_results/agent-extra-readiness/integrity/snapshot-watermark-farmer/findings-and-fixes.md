# Findings and fixes (ranked)

Counts: **Critical 0, High 0, Medium 0, Low 3.** All findings are source-verified (file:line + live-caller chain); runtime was **not re-probed**. No path was found that skips or duplicates committed rows.

## W-01 (Low) Append watermarks are not observable

- Evidence class: source-verified.
- File/symbol: `src/farmbench/persistence/snapshot-storage.ts#readWatermarks` (111-126), `#writeWatermarks` (129-140); sole caller `persistLedgerAndEvents` (150-152, 222-229).
- Why: the cursor is internal to persistence and absent from the `RunStoreReader` slice (`run-store.ts` interface around 150-190), so neither the agent nor an operator can compare cursor values with stored row counts before a commit; exactly-once behavior is only observable indirectly.
- Exact fix: add the watermarks (and, ideally, the last row hash) to the reader slice and a run-inspection readout.
- Regression: positive - a committed run reports watermark == row count; negative - a fresh run reports 0.

## W-02 (Low) The count cursor does not verify the prefix it assumes

- Evidence class: source-verified.
- File/symbol: `src/farmbench/persistence/snapshot-storage.ts#persistLedgerAndEvents` (155-160, 184-229).
- Why: the cursor is a count over arrays assumed append-only. The loop starts at the watermark, so a rewrite of a row *inside* the prefix would not be re-checked at write time (read-side row hashes still verify the stored rows). Today the in-memory code only annotates postings appended in the same call (`crop-plan.ts:33-49`, `agronomy.ts:753-769`), so this is defensive only.
- Exact fix: store the hash of the last committed posting/event in `run_meta` with the watermark and compare it before appending.
- Regression: positive - a changed prefix row is detected at commit; negative - a normal commit is unchanged.

## W-03 (Low) Transcript append is not idempotent on a crash-retry

- Evidence class: source-verified.
- File/symbol: `src/farmbench/runner/session-commit.ts#commitSessionPhase` (84-117); `src/farmbench/persistence/run-store.ts#appendTranscriptEntriesImpl` (1018-1040); contrast `appendDayLogImpl` (1223-1236) and `writeSnapshotImpl` dedupe.
- Why: the day-log and snapshot writes dedupe identical retries, but transcript entries are inserted unconditionally. An in-process retry is safe because the session snapshot restores `persistedTranscriptLength` (`session-snapshot.ts:137-138`) and the batch rollback truncates durable rows; a crash after the DB commit but before the length advanced would append the slice twice on retry.
- Exact fix: persist a transcript watermark (or a natural key on the entry) and skip entries at or below it on retry.
- Regression: positive - committing the same slice twice yields one set of entries; negative - a normal commit appends once.

## Verified strengths (no finding)

- Watermark writes are in the same transaction as the row appends (`snapshot-storage.ts` inside `run-store.ts:1192-1202`).
- Rollback resets both watermarks atomically with the deletes (`run-store.ts:1103`).
- Rescan-from-zero on a shrunken array is explicit and idempotent (`snapshot-storage.ts:155-160`).
- Ledger/event primary keys make duplicate rows structurally impossible.
