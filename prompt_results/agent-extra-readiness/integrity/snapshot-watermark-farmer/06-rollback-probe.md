# 06 — Rollback probe

## Stage question

Force a rollback and rescan; are already-committed rows skipped correctly
without loss?

## Source trace

| Symbol | Location | Role |
|---|---|---|
| `snapshotSessionMutable` | `src/farmbench/runner/session-snapshot.ts:67` | captures mutable session seams + `checkpointRun` |
| `restoreSessionMutable` | `src/farmbench/runner/session-snapshot.ts:102` | restores state and calls `store.truncateRunAfter` (line 151-155) |
| `checkpointRunImpl` | `src/farmbench/persistence/run-store.ts:1264` | records max `day_log` / `state_snapshot` / `transcript_entry` ids; does **not** record posting/event watermarks |
| `truncateRunAfterImpl` | `src/farmbench/persistence/run-store.ts:1306` | deletes day-log/snapshot/task/memory/grid/transcript rows past the checkpoint, then resets both watermarks to 0 (lines 1331-1334) |
| `readWatermarksOrNull` / `writeWatermarks` | `snapshot-storage.ts:126,146` | cursor read/write on the next commit |

### Live-caller chain / reachability

- `restoreSessionMutable` has **no caller in `src/`**. It is imported only to be
  re-exported from `src/farmbench/runner/dispatcher.ts:108` and is exercised only
  by tests (`tests/unit/zz-todo-v3-contracts.test.ts`). `lat.md/tools.md` states
  explicitly: "`restoreSessionMutable` exists but is unused by the dispatcher."
- `truncateRunAfter` has no production caller other than `restoreSessionMutable`.
- There is no CLI command and no agent tool that triggers a rollback. Therefore a
  365-day agent cannot "force a rollback and rescan" through the public tool
  surface; only the store API (operator/test) can.

## Runtime probe (`--seed 1`)

The probe drove the store API directly after 4 simulated days (day-log id 21,
snapshot id 17, transcript id 16), advanced one more day, then rolled back:

| Check | Observed |
|---|---|
| snapshot rows after truncate | 17 (reverted to checkpoint) |
| watermark after advancing | `{ postingCount: 47, eventCount: 0 }` |
| watermark immediately after truncate | `{ postingCount: 0, eventCount: 0 }` (reset) |
| ledger rows at checkpoint / after advance / after truncate / after rescan | 40 / 47 / **47** / **47** |
| ledger postings in restored state | 40 |
| watermark after rescan commit | `{ postingCount: 40, eventCount: 0 }` |
| `readLedgerEvidence(runId)` after rescan | **47** rows (vs cursor 40) |
| orphan ledger rows beyond the restored cursor | **7** (`POST-000041`…) |

What this means:

- The snapshot stream and the re-commit dedupe worked: no snapshots were lost or
  duplicated, `ON CONFLICT DO NOTHING` prevented duplicate ledger inserts, and the
  cursor was rewritten to the rolled-back state length (40).
- The normalized append table was **not** rolled back: the 7 rows appended in the
  rolled-back day remain. `readLedgerEvidence` now returns rows that are not part
  of the committed state.

## What works

- Truncation reverts day-logs, snapshots, tasks, memory, grid and transcript rows.
- The forced rescan from zero is idempotent (content-addressed inserts).
- The restored cursor matches the restored state.

## What is broken or missing for an AI agent

- **F2 (High):** rollback + rescan leaves orphan ledger/event rows beyond the
  restored cursor. A verifier or dashboard reading `readLedgerEvidence` /
  `readEventEvidence` sees postings from a branch that never happened in the
  replayed state. The cursor no longer describes the append table.
- **F7 (Medium):** rollback is unreachable from the public tool surface (and from
  the CLI). The prompt's stage 6 cannot be exercised by an AI agent; only tests
  and store-level scripts can.
- **F6 (Low):** `checkpointRun` captures only row ids, not the posting/event
  cursor, so `truncateRunAfter` cannot restore the previous cursor and always
  forces a full rescan even for a no-op rollback.

## Fix

1. **Prune the append table on truncate (recommended).** In
   `truncateRunAfterImpl`, after deleting snapshots, load the checkpoint
   snapshot's state (if `snapshotAvailable`) and delete `ledger`/`events` rows
   whose `posting_id`/`event_id` is not in that state, or delete rows with ids
   greater than the last committed seq. Keep the content-addressing guard for the
   retained prefix.
2. **Or bound reads by the cursor.** Change `readLedgerRows`/`readEventRows` to
   accept the run's watermark and return only the committed prefix (ordered by
   insertion rowid, matching the state array order). Document that retained rows
   are a scratchpad, not evidence.
3. Persist the posting/event cursors inside the checkpoint (extend
   `RunCheckpoint`) so a rollback can restore or verify them without a full scan.
4. If rollback is meant to be part of the agent loop, expose an explicit
   operator/CLI action; otherwise keep the docs honest that it is an internal
   test-only path.

