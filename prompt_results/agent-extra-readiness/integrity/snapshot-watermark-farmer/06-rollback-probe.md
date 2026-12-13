# Stage 6 - Rollback probe

Force a rollback and rescan; are already-committed rows skipped correctly without loss?

## What works

- `truncateRunAfterImpl` (`run-store.ts:1085-1115`), reached from the batch rollback path (`session-snapshot.ts` restore) and the store interface (`run-store.ts:563-573`), deletes day logs, snapshots, tasks, memory, grid rows and transcript entries past the checkpoint and resets both watermarks to 0 - all in one transaction.
- Ledger and event rows are deliberately **not** deleted (`lat.md/persistence.md#Run store`): they are content-addressed, so the next commit rescans from 0 and `ON CONFLICT DO NOTHING` makes re-insertion idempotent (`snapshot-storage.ts:164-183`).
- A rollback that shrinks the arrays below a stale watermark is handled explicitly: `postingStart`/`eventStart` fall back to 0 (`snapshot-storage.ts:155-160`), with the comment naming the rollback case.
- If a replayed row differs, the post-commit guard throws instead of silently keeping the old row (`:190-201`).

## What is missing

- The rescan cost is O(all postings) after every truncation; for a long season with a big ledger that is a real but bounded cost. No finding.

## Verdict

Functional: rollback cannot lose committed rows and cannot duplicate them.
