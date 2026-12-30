# 04 — Watermark write

## Stage question

Is `writeWatermarks` atomic with the row append, so that no gap or double advance
can occur?

## Source trace

- `writeWatermarks` — `src/farmbench/persistence/snapshot-storage.ts:146`. Runs
  `UPDATE run_meta SET posting_watermark = ?, event_watermark = ? WHERE run_id = ?`.
- It is called once at the end of `persistLedgerAndEvents`
  (`snapshot-storage.ts:239-246`) with `state.ledger.postings.length` and
  `state.events.length`.
- `persistLedgerAndEvents` is called at the top of `writeSnapshotImpl`
  (`snapshot-storage.ts:68`).
- `writeSnapshotImpl` is called inside `commitPhaseImpl`'s
  `db.transaction(...)` (`run-store.ts:1408-1448`).
- The append loop starts at `watermarks.postingCount` / `watermarks.eventCount`,
  but rescans from 0 when the state array shrank below the watermark
  (`snapshot-storage.ts:170-177`).
- `truncateRunAfterImpl` explicitly resets both watermarks to 0
  (`run-store.ts:1331-1334`), forcing a full rescan.
- Inserts use `ON CONFLICT (run_id, posting_id) DO NOTHING` plus a payload/hash
  equality guard (`snapshot-storage.ts:181-238`), so a rescan is idempotent.

### Atomicity argument

Because all three steps — ledger/event inserts, snapshot insert, and the
watermark `UPDATE` — execute inside the single `commitPhaseImpl` transaction,
either all commit or none do. There is no code path that appends rows and then
updates the watermark outside that transaction for the same commit.

## Runtime probe (`--seed 1`)

- `watermarkMatchesState = { postingWatermark: 40, statePostingCount: 40,
  eventWatermark: 0, stateEventCount: 0, ledgerRows: 40, eventRows: 0 }` after
  16 commits.
- `commitRetryProbe` showed the cursor did not move on retried commits.
- Re-committing an identical state on a new tick appended 0 rows (covered by
  `tests/unit/persistence/integrity.test.ts:186`, which passes).

## What works

- Write + append are genuinely atomic in phase mode.
- Content-addressed inserts + hash guard make a rescan idempotent; re-persisting
  the same rows cannot create duplicates.
- Schema-version gating (`readSchemaVersion(db) >= 5`) prevents writing to
  legacy stores that lack the columns.

## What is broken or missing for an AI agent

- **F2 (High, discovered in stage 6):** the append table is *not* rolled back
  with the cursor. `writeWatermarks` happily rewrites the cursor to the smaller
  rolled-back state length while `ledger`/`events` rows past that point remain in
  the table. This is not a write atomicity bug, but the "cursor == appended row
  prefix" invariant no longer holds after a rollback.
- **F3 (Medium):** in nightly mode `writeSnapshotImpl` (and thus
  `writeWatermarks`) is skipped on non-boundary commits, so the cursor is not
  written per commit.
- **F5 (Low):** `writeWatermarks` is an `UPDATE` with no row-count check; a
  missing `run_meta` row silently leaves nothing written.

## Fix

- Add a `changes === 1` assertion to `writeWatermarks` (or return a boolean) so a
  missing metadata row fails loudly instead of silently.
- For rollback, see [06-rollback-probe.md](06-rollback-probe.md): prune or
  watermark-filter normalized rows so the append prefix still matches the cursor.
- Clarify nightly-mode cursor semantics in the docs.

