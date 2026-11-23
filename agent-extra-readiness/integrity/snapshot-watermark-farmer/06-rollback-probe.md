# Stage 6 — Rollback probe

## Question

If a phase is rolled back and rescanned, are already-committed rows skipped correctly without loss?

## Intended contract (docs)

`lat.md/runner-internals.md#Session snapshots and perturbation` says `snapshotSessionMutable` / `restoreSessionMutable` "implement transactional batches." `lat.md/tools.md#Dispatcher sessions` says `invokeBatch` runs multi-call rounds "transactionally with rollback." `lat.md/persistence-formats.md#Snapshot storage module` says `persistLedgerAndEvents` appends only newer records and rejects post-commit edits; the `RunStore.truncateRunAfter` contract (`src/farmbench/persistence/run-store.ts:151-164`) documents that ledger/event rows are content-addressed and "intentionally retained: re-committed runs converge instead of duplicating."

## What works

- The rollback path is live and wired: `src/farmbench/runner/dispatcher.ts#invokeBatch:1508-1539` snapshots mutable state, and on any `ok:false` result calls `restoreSessionMutable`, which calls `store.truncateRunAfter` (`src/farmbench/runner/session-snapshot.ts#restoreSessionMutable:140-148`). `snapshotSessionMutable:93-98` captures the checkpoint from `session.lastCommitted ?? checkpointRun()`.
- Forced `--seed 1` rollback behaved as documented for the append tables. Starting at snapshots 6 / day logs 5 / transcripts 6 / ledger rows 7 / watermark `{7,0}`, two more phases were committed (snapshots 8, ledger rows 9), then `truncateRunAfter(checkpoint)` trimmed snapshots 8→6, day logs 7→5, transcripts 7→6, **retained all 9 ledger rows**, and reset the watermark to `{0,0}`. Re-committing the captured earlier state restored the watermark to `{7,0}` with ledger rows still 9 — `noLedgerDuplicationOnRescan: true`, `watermarkRestored: true`. No committed ledger row was lost and no duplicate was inserted.
- The payload-equality guard means a post-commit edit to a retained row is rejected rather than silently overwritten (`snapshot-storage.ts:169-176,181-188`).

## What is broken or missing for an AI agent

- **The rollback anchor can be a duplicate row** (stage 3). `mergeCommittedCheckpoint` takes the highest id from a retried commit, so `truncateRunAfter` may truncate *past* the legitimate frame set to a duplicate anchor; the retained ledger/event rows then correspond to no surviving snapshot. Because those rows are unread (stage 2), the divergence is invisible until someone adds a consumer or a completeness check.
- **Only state, transcript, day logs, and snapshots are truncated; the append tables are not, by design.** After the probe rollback, ledger rows (9) outnumbered the restored state's postings (7). A replay built from `state_json` is consistent; a future replay built from the `ledger` table would show two ghost postings (`POST-0000008`, `POST-0000009`) from the discarded phases. The "converge instead of duplicating" comment is true for re-insertion, not for the retained rows themselves.
- **No agent-facing rollback tool.** The 408-tool registry contains no `watermark|cursor|checkpoint|replay` tool (stage 1), so a model cannot force or observe a rescan; only `invokeBatch`'s internal error path exercises it.
- Retention pruning is a separate, silent truncation. `pruneSnapshots:32-60` deletes old snapshots by id with no cursor reconciliation; with `snapshotRetention > 0` a replay window can legitimately start after tick 0 without any agent-visible notice.

## Fix

1. Make the commit key idempotent (stage 3) so the rollback anchor is always a unique, real commit; reject a `checkpoint` that does not correspond to an existing row.
2. Either delete ledger/event rows past the checkpoint in `truncateRunAfterImpl` (using their `start_tick`/`tick` columns) or document and assert that replay never reads them; add a test that post-rollback `ledgerRows === state.postings.length`.
3. Expose a read-only `get_replay_status` (stage 1) with the checkpoint and a `prunedFromTick` field so an agent can see the replay window's lower bound.

## Evidence citations

`src/farmbench/runner/dispatcher.ts#invokeBatch:1479-1569`; `src/farmbench/runner/session-snapshot.ts#snapshotSessionMutable:67-99`, `#restoreSessionMutable:102-149`; `src/farmbench/persistence/run-store.ts#truncateRunAfter:553-563`, `#truncateRunAfterImpl:1026-1073`, `#checkpointRunImpl:992-1023`; `src/farmbench/persistence/snapshot-storage.ts#persistLedgerAndEvents:134-198`, `#pruneSnapshots:32-60`. `--seed 1` probe: `probe-rollback.out.json` (`rollback`), `probe-complete.out.json`. `lat.md/runner-internals.md#Session snapshots and perturbation`, `lat.md/tools.md#Dispatcher sessions`, `lat.md/persistence-formats.md#Snapshot storage module`.
