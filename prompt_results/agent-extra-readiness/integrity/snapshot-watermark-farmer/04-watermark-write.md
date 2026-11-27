# Stage 4 — Watermark write

## Question

Is `writeWatermarks` atomic with the row append, so no gap or double advance occurs?

## Intended contract (docs)

`lat.md/persistence-formats.md#Snapshot storage module` says `persistLedgerAndEvents` "appends only records newer than the per-run watermark and rejects any post-commit edit." `lat.md/persistence.md#Run store` says the store is an audit trail where every phase commit binds state, transcript, and grid truth. `lat.md/persistence-formats.md#Atomic writes` and `#Prepared statement cache` describe atomic replace-on-rename and a scoped statement cache. `lat.md/season-workflows.md#Progress and resume` expects recovery without rerunning finished attempts.

## What works

- **Atomicity within a `phase`-mode commit is real.** `commitPhaseImpl` wraps `appendDayLogImpl` + `writeSnapshotImpl` (+ its `persistLedgerAndEvents` → `writeWatermarks`) + transcript append + pruning in one `db.transaction` (`src/farmbench/persistence/run-store.ts#commitPhaseImpl:1141-1156`). `createRun:318-337` does the same for the opening snapshot. The `--seed 1` probe never observed a state where `wm.postingCount` differed from the appended `ledgerRows` after a successful commit.
- **Idempotent rescan is real.** `persistLedgerAndEvents` inserts with `ON CONFLICT (run_id, posting_id) DO NOTHING` and, on a conflict, compares the stored payload, throwing only when it genuinely differs (`snapshot-storage.ts:154-189`). A `--seed 1` tamper attempt produced `STATE_HASH_MISMATCH` on read; the append guard would likewise reject a changed posting.
- Rollback resets the cursor deliberately: `truncateRunAfterImpl:1051-1063` sets `posting_watermark = 0, event_watermark = 0` so the next commit rescans from zero. Probe: after `truncateRunAfter`, watermark was `{0,0}` and the next commit restored it to `{7,0}` with no new ledger rows (9 before, 9 after).

## What is broken or missing for an AI agent

- **The cursor is not advanced once per phase commit on the live season path.** `src/farmbench/season/attempt.ts:416` opens the store with `snapshotMode: 'nightly'`. In that mode `commitPhaseImpl:1145-1149` calls `writeSnapshotImpl` only when `snapshotMode === 'phase' || tick === 0 || phase === 'night'`; since `persistLedgerAndEvents` (and therefore `writeWatermarks`) lives inside `writeSnapshotImpl`, the cursor does **not** move on morning/afternoon/evening commits. Nightly-mode `--seed 1` probe: at tick 2 (evening) state had 3 postings but `wm.postingCount = 2` and `ledgerRows = 2`; at the night→morning commit (tick 4) the watermark jumped to 7. No rows are lost — they are appended in bulk at night — but "advance exactly once per commit" is false for every season, and the post-commit-edit guard is not applied until night.
- **The cursor advance protects an unread table** (stage 2): the atomic transaction is atomic about inserting ledger/event rows nobody consumes. The part an agent can observe — the snapshot stream — has its own, separate duplication problem (stages 3 and 7).
- **Sequence-based ids weaken the guard's semantics.** Posting ids are `POST-${String(ledger.postings.length + 1).padStart(6,'0')}` (`src/farmbench/engine/ledger.ts#postLedgerEntry:171-178`), not content hashes, despite the comment at `snapshot-storage.ts:145-146` calling inserts "content-addressed." A divergent rescan that reuses a sequence id with a different payload is rejected as a post-commit edit rather than converging; the guard fires, but for the wrong reason and with no agent-facing explanation.

## Fix

1. Move `persistLedgerAndEvents` (and its `writeWatermarks`) out of `writeSnapshotImpl` and call it unconditionally from `commitPhaseImpl` for every commit and every snapshot mode; keep the `takeSnapshot` decision only for the `state_snapshot` row.
2. Make posting/event ids content-addressed (hash of canonical payload plus a stable ordinal) so the equality guard truly means "same logical row" and a divergent rescan converges instead of throwing.
3. Expose the watermark through `get_replay_status` (stage 1) and document the nightly-mode cadence in `lat.md/persistence-formats.md#Snapshot storage module`.

## Evidence citations

`src/farmbench/persistence/snapshot-storage.ts#writeSnapshotImpl:64-99`, `#persistLedgerAndEvents:134-198`, `#writeWatermarks:121-132`, `#readWatermarks:103-118`; `src/farmbench/persistence/run-store.ts#commitPhaseImpl:1128-1157`, `#createRun:318-337`, `#truncateRunAfterImpl:1026-1073`; `src/farmbench/season/attempt.ts:416`; `src/farmbench/engine/ledger.ts#postLedgerEntry:171-178`. `--seed 1` probes: `probe-rollback.out.json` (`wmAfterTruncate`, `wmAfterRescan`, `ledgerRowsRetained`), `probe-nightly.out.json`. `lat.md/persistence-formats.md#Snapshot storage module`, `lat.md/season-workflows.md#Progress and resume`.
