# 03 — Commit phase

## Stage question

Does `commitSessionPhase` advance the cursor exactly once per successful commit,
including on retry?

## Source trace

| Symbol | Location | Role |
|---|---|---|
| `commitSessionPhase` | `src/farmbench/runner/session-commit.ts:77` | slices the uncommitted transcript, calls `store.commitPhase`, merges checkpoint ids by `Math.max`, advances `persistedTranscriptLength`, trims the in-memory tail to 5,000 |
| `commitPhase` (facade) | `src/farmbench/persistence/run-store.ts:556` | forwards to `commitPhaseImpl` |
| `commitPhaseImpl` | `src/farmbench/persistence/run-store.ts:1408` | one `db.transaction(...)`: day-log append → snapshot write (`writeSnapshotImpl` → `persistLedgerAndEvents` → `writeWatermarks`) → transcript slice → prune |
| callers of `commitSessionPhase` | `src/farmbench/runner/phase-advance.ts:162` (`advanceSessionPhase`) and `:204` (`persistReflectionResolution`) | live dispatcher path reached from `end_phase` / `end_day` |
| other production `commitPhase` caller | `src/farmbench/cli/commands/run.ts:147` (`persistScoredRun`) | scripted/scored run terminal commit |

The cursor write is inside the same transaction as the append and snapshot
insert, so a thrown error rolls back both.

`commitSessionPhase` itself returns early when `session.persistence` is
`undefined` (`session-commit.ts:85`); that is the only "no commit" branch.

## Runtime probe (`--seed 1`)

Four full simulated days through the public dispatcher
(`end_phase` × 3 then `end_day`), 16 commits:

| Step | Tool | Clock after | State postings | Watermark | Snapshots | Ledger rows |
|---|---|---|---|---|---|---|
| 0 | end_phase | d1 afternoon | 2 | 2 | 2 | 2 |
| 1 | end_phase | d1 evening | 3 | 3 | 3 | 3 |
| 2 | end_phase | d2 morning | 19 | 19 | 5 | 19 |
| 3 | end_day | d2 morning | 19 | 19 | 5 | 19 |
| 4 | end_phase | d2 afternoon | 20 | 20 | 6 | 20 |
| 6 | end_phase | d3 morning | 26 | 26 | 9 | 26 |
| 10 | end_phase | d4 morning | 33 | 33 | 13 | 33 |
| 15 | end_day | d5 morning | 40 | 40 | 17 | 40 |

- After every commit, `watermark.postingCount === state.ledger.postings.length === ledger row count`.
- `end_day` at a day boundary where the clock did not move a tick produced no
  new snapshot and left the cursor unchanged (step 3, 7, 11, 15) — exact-once,
  not twice.
- Retry probe: calling `store.commitPhase` twice with the same state/tick/payload
  left `snapshotRows` at 17 and the cursor at 40 (no double-advance); the
  duplicate day-log payload deduped to one row.

## What works

- Phase-mode cursor advancement is exactly once per successful commit, atomic,
  and idempotent on retry.
- `commitSessionPhase` advances `persistedTranscriptLength` only after a
  successful store call, so a rolled-back commit does not skip transcript rows
  on retry.

## What is broken or missing for an AI agent

- **F3 (Medium):** in `snapshotMode: 'nightly'` the cursor does **not** advance
  per commit. `commitPhaseImpl` only calls `writeSnapshotImpl` — and therefore
  `persistLedgerAndEvents` / `writeWatermarks` — when `snapshotMode === 'phase'`
  or the tick is a night/year boundary (`run-store.ts:1424-1428`). The nightly
  probe showed: after an `end_phase` commit with state postings 3, the cursor
  stayed at 2, then jumped 2 → 19 at the night snapshot. An agent or reader that
  assumes "cursor advanced once per commit" is wrong under nightly mode.
- **F4 (Medium):** there is no public way for an agent to *cause* a commit other
  than the clock tools; that part is fine. But nothing on the tool surface tells
  the agent whether the commit persisted (see 01).

## Fix

- Either persist ledger/event rows (and advance the cursor) on every commit in
  nightly mode while keeping the snapshot cadence nightly, or document explicitly
  in `lat.md/persistence-formats.md#Snapshot storage module` and
  `lat.md/runner-internals.md#Concurrency and commit helpers` that
  `snapshotMode: 'nightly'` means cursor-advance-per-night-checkpoint.
- Add a per-commit cursor read tool (see 01) so the agent can verify persistence.

