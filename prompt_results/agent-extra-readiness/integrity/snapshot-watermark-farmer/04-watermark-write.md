# Stage 4 — Watermark write

Question: trace `writeWatermarks`; is it atomic with the row append so no gap or double advance occurs?

## The code

`persistence/snapshot-storage.ts#writeWatermarks` runs one statement:

```sql
UPDATE run_meta SET posting_watermark = ?, event_watermark = ? WHERE run_id = ?
```

with `state.ledger.postings.length` and `state.events.length`, called at the end of `persistLedgerAndEvents` after every row in the slice has been inserted (or confirmed identical). It ignores the statement's `changes` count, so a missing `run_meta` row is a silent no-op rather than an error.

## Atomicity: holds today

Every call site of `persistLedgerAndEvents` is inside a SQLite transaction on the same connection:

| Path | Transaction owner |
|---|---|
| `run-store.ts#createRun` | `db.transaction` around opening + first snapshot |
| `run-store.ts#writeSnapshot` | `db.transaction` |
| `run-store.ts#commitPhaseImpl` | `db.transaction` |
| `run-store.ts#backfillNormalizedRecords` | the v3 migration transaction |

So the row appends and the cursor write commit together; a crash cannot leave the cursor ahead of the rows (the reverse, rows ahead of the cursor, is harmless because inserts are idempotent). There is no standalone caller of `writeWatermarks`, and no concurrent writer can interleave because the run directory is locked (`run-directory.ts#acquireRunLock`).

## F-03 (Medium) — the cursor is a count over arrays the engine rewrites in place

`persistLedgerAndEvents` slices with `state.ledger.postings.slice(watermarks.postingCount)`. That is sound only if the first `postingCount` elements never change. The codebase does not guarantee that:

- `engine/agronomy.ts#withWeedOrderTags` (live caller: the agronomy tick at `agronomy.ts:2222`) maps over `ledger.postings` and returns **new posting objects with the same ids** for indices past a captured `beforeCount`.
- `engine/crop-plan.ts#withPostingFieldId` (live callers: `crop-completion-harvest.ts:515` and `:556`) does the same for harvest/rock-damage postings.

Today both rewrites happen in the same tick that created the posting, before the commit that first persists it, so no stored row diverges. But the invariant "a persisted posting's payload never changes" is neither asserted nor documented on `FarmState.ledger`. If a future path rewrites a posting below the watermark, `persistLedgerAndEvents` will never re-read it, the payload-equality guard will never fire, and the ledger evidence table will silently disagree with the state that replay/scoring reads. A rollback resets the watermark to zero and would then throw on the conflicting id instead of converging.

Fix: make the cursor identity-based (persist the last appended posting id/event id, and verify the array prefix still ends with it), or assert immutability of the committed prefix (e.g., compare the posting at `watermark - 1`), or add an engine invariant that ledger postings are append-only. The count cursor alone is a documented-but-unenforced assumption.

## F-09 (Low) — rollback zeroes the cursor instead of restoring the checkpoint

`run-store.ts#truncateRunAfterImpl` runs `UPDATE run_meta SET posting_watermark = 0, event_watermark = 0` after deleting the rolled-back rows. Correct but O(n): the next commit rescans every retained posting/event. Storing the checkpoint's counts (or the id cursor from F-03) and restoring those would keep the exactly-once property with no full rescan. The reset is also the only reason a divergent re-commit *fails closed* today (it forces the payload-equality guard to see the retained rows).

## F-07 (Low) — provider-turn retention is not atomic on the live batch path

`run-store.ts#recordProviderTurns` inserts the batch inside `db.transaction` but runs the retention `DELETE` afterwards, outside it. The single-turn `recordProviderTurn` does both in one transaction, but the live caller is the batch path: `providers/session.ts` batches provider turns and calls `recordProviderTurns` (session.ts:657). A failed prune leaves the table above `PROVIDER_TURN_RETENTION` until the next batch; the documented "a failed prune cannot leave an unpruned extra row" guarantee only covers the unused single-turn method.

## Assessment

The watermark write is atomic with the append on every live path and cannot double-advance. Its weaknesses are contract-level: unvalidated values ([F-08](../findings-and-fixes.md#f-08-low)), count-vs-identity ([F-03](../findings-and-fixes.md#f-03-medium)), zero-reset on rollback ([F-09](../findings-and-fixes.md#f-09-low)), and the batch retention gap ([F-07](../findings-and-fixes.md#f-07-low)).

Evidence: source-verified (`persistence/snapshot-storage.ts`, `persistence/run-store.ts`, `engine/agronomy.ts`, `engine/crop-plan.ts`, `engine/crop-completion-harvest.ts`, `providers/session.ts`).
