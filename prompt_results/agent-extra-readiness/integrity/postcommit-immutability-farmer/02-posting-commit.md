# Stage 2 - Posting commit

Trace `persistLedgerAndEvents`; does it append rows in a way that fixes their content at commit?

## What works

`persistLedgerAndEvents` (`src/farmbench/persistence/snapshot-storage.ts:142-230`):

1. reads the per-run watermarks from `run_meta` and rescans from zero when a rollback shrank the arrays (`:147-160`);
2. inserts each new posting with `INSERT ... ON CONFLICT (run_id, posting_id) DO NOTHING` (`:164-168`);
3. on a conflict (`result.changes === 0`), reads the stored row and throws if either the payload JSON or the stored `row_hash` differs from what is being written (`:190-201`);
4. repeats the same for events (`:203-220`);
5. advances the watermarks only after every row is reconciled (`:222-229`).

Because the insert never updates, a committed row's content can only change by an out-of-band SQL write - and the next persistence attempt would detect it. The whole thing runs inside the store transaction (`run-store.ts:1192-1202`), so a detected change rolls back the commit.

In-memory ledger writes are append-only: `postLedgerEntry` appends a posting and updates account totals (`ledger.ts:147-257`). The only in-place posting edits (`crop-plan.ts#withPostingFieldId:33-49`, `agronomy.ts#withWeedOrderTags:753-769`) annotate postings appended in the same call, using a length captured immediately before the post - they never rewrite a previously committed posting.

## What is missing

- `P-01` (Low): the post-commit detection throws a plain `Error` (`snapshot-storage.ts:199,218`), not a typed `HarnessError`/`PersistedDataError`, and the message omits the run id. `lat.md/error-model.md` expects harness faults to be typed records.

## Verdict

Functional: committed content is fixed at commit and a differing rewrite is rejected.
