# Stage 6 — Rollback probe

Question: force a rollback and rescan; are already-committed rows skipped correctly without loss?

## The rollback path

`run-store.ts#truncateRunAfterImpl` is the only rollback primitive. Given a checkpoint (`dayLogId`, `snapshotId`, `transcriptId`) it deletes, in one transaction:

- `day_log` rows with `id >` checkpoint,
- `memory_snapshot`, `tasks`, `grid_snapshot` and `state_snapshot` rows tied to snapshots past the checkpoint,
- `transcript_entry` rows past the checkpoint,
- and it resets `posting_watermark = 0, event_watermark = 0` so the next commit rescans the retained `ledger`/`events` rows (which are deliberately kept).

The checkpoint comes from `run-store.ts#checkpointRunImpl` (`MAX(id)` per table).

## Who can trigger it

`grep` over `src/`: `truncateRunAfter` is called only from `runner/session-snapshot.ts#restoreSessionMutable`. `restoreSessionMutable` is called only from `tests/unit/zz-todo-v3-contracts.test.ts`. The dispatcher re-exports it (`dispatcher.ts`) but `invokeBatch` never calls it. The dashboard's `/api/runs/:runRef/integrity` calls `checkpointRun` read-only and never truncates.

So in production the rollback probe is **not reachable**: there is no live caller that rolls a run back. The unit test `tests/unit/persistence/transcript-evidence.test.ts` ("checkpoint and truncate roll back day-logs, snapshots, tasks, and transcript") proves the primitive itself works, and `tests/unit/persistence/migration-verification.test.ts` writes watermarks directly.

## F-04 (Medium) — snapshot without restore, and a hot-path deep clone

`runner/dispatcher.ts#invokeBatch` calls `snapshotSessionMutable(session)` on every batch, but the function only uses `snapshot.idempotency`, `snapshotPhaseFor(snapshot)`, `snapshot.run.state.clock.ticks` and `snapshot.roundsUsed`. `restoreSessionMutable` is never invoked. Meanwhile `snapshotSessionMutable` deep-clones the entire grid store (`cloneGridStore` → `structuredClone` of every `FieldGrid`, ~30 Float32Arrays of 161,800 cells for the opening field, plus thermal arrays) on every round. That clone is pure waste in the live path, and the "transactional batch" capability the module documents does not exist in production: a failed batch keeps its partial effects (the documented behaviour of `invokeBatch`).

Fix: either wire `restoreSessionMutable` into the batch failure path (all-or-nothing batches), or shrink `snapshotSessionMutable` to the fields `invokeBatch` actually reads and delete the dead restore export. The docs already say calls apply independently, so the second option matches the intended contract.

## Divergent re-commit after rollback

If rollback were wired, a re-run that diverges from the rolled-back branch would reuse posting ids, because `postLedgerEntry`'s `nextPostingSequence` lives in the rolled-back state (`engine/ledger.ts`). After the watermark reset, the rescan compares the new payload with the retained row of the same id and throws `ledger posting POST-… changed after commit`. That is fail-closed (no silent duplicate), but it means rollback-then-retry only converges when the branch is identical; the doc claim "content-addressed inserts make re-persistence idempotent" covers the same branch, not a divergent one.

## Watermark reset cost

[F-09](../findings-and-fixes.md#f-09-low): the reset to zero forces a full rescan of every retained posting/event on the next commit. Correct, but O(n) per rollback and the reason the divergent branch is detected at all.

## Assessment

The rollback primitive is correct and tested, but it is dead in production and the surrounding session snapshot pays a large clone for a restore that never happens. Under the lens "can rollback or replay rescan drop records?", the answer is no for a same-branch rescan and a loud failure for a divergent one; the more relevant defect is that no production path exercises it.

Evidence: source-verified (`persistence/run-store.ts`, `runner/session-snapshot.ts`, `runner/dispatcher.ts`, `engine/ledger.ts`, `_elysia/app/src/routes/runs.ts`); tests read as source (`tests/unit/zz-todo-v3-contracts.test.ts`, `tests/unit/persistence/transcript-evidence.test.ts`).
