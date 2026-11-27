# Stage 6 — Rollback probe

**Design claim.** `lat.md/persistence-formats.md#Snapshot storage module`: a rollback that shrinks the arrays below the watermark forces a rescan from zero; `lat.md/persistence.md`: `truncateRunAfter` rebuilds a replay prefix while content-addressed ledger/event rows are retained.

**Source-verified chain.** `src/farmbench/runner/session-snapshot.ts:152` calls `store.truncateRunAfter(...)` on batch rollback → `run-store.ts#truncateRunAfter` (`:556-566`) wraps `truncateRunAfterImpl` (`:1035-1082`) in `db.transaction`. That function deletes day logs, memory, tasks, grid and snapshots past the checkpoint (`:1042-1059`) and then executes
`UPDATE run_meta SET posting_watermark = 0, event_watermark = 0 WHERE run_id = ?` (`:1060-1062`, run at `:1072`). Ledger/event rows are deliberately **not** deleted (comment `:1034`). On the next commit, `persistLedgerAndEvents` sees watermark 0 (and/or an array shorter than the watermark), starts at index 0 (`snapshot-storage.ts:155-160`), and re-inserts with `ON CONFLICT DO NOTHING` (`:164-178`), so existing rows are preserved and no duplicate is minted. `writeWatermarks` then sets the cursor back to the array length (`:222-229`).

**Test specification.** `tests/unit/persistence/transcript-evidence.test.ts:94-123` specifies checkpoint/truncate rollback of day logs, snapshots, tasks and transcript; `tests/unit/persistence/integrity.test.ts:185-241` specifies append-only + watermark behavior across commits.

**What works.** Already-committed rows are skipped safely (conflict no-op) and not dropped; the rescan is lossless.

**What is broken/missing.** Resetting cursors to **0 for the whole run** rather than to the checkpoint's committed counts means every rollback forces a full re-scan and digest comparison of all postings/events, O(total rows) per rollback. `checkpointRunImpl` (`run-store.ts:1001-1032`) only stores dayLog/snapshot/transcript ids, not posting/event counts, so the precise watermark cannot be restored. Also, rows belonging solely to the discarded suffix remain in the evidence tables forever (by design), so a replay that reads evidence tables directly could see post-commit events that no longer exist in state — a semantic, not a cursor, divergence.

**Fix.** Add `postingCount`/`eventCount` to the checkpoint record and restore those values on truncate; optionally prune evidence rows whose ids exceed the restored counts if strict prefix replay is required.

**Evidence class:** source-verified. No runtime probe run.
