# Findings and fixes — crash-consistent write-ahead replay probe

Executed 2026-12-29 against the current tree, seed `1`, no provider.
Evidence classes: `runtime-probed` (scenarios A/B/C) and `source-verified`.
Ranked by severity.

## What passed (for context)

- SIGKILL after Night mutation, before commit → replay reproduces the clean
  run exactly (hash `23f7d9e4…`).
- SIGKILL inside a commit transaction → SQLite WAL rolls the partial transaction
  back; no torn state.
- SIGKILL after the Night commit → the committed frame is durable and is not
  re-posted.
- Exactly-once: 19 postings, unique, identical to the clean run; idempotent
  re-commit leaves snapshots at 5 and ledger rows at 19.
- Chain validity: 5 snapshots revalidate, manifest + archive verify, tampered
  snapshot → `STATE_HASH_MISMATCH`, tampered ledger row → `ROW_HASH_MISMATCH`.
- Determinism: recovered = clean = fresh seed-1 run (same hash, same score
  `22,056,774` cents).

---

## F1 — High — No write-ahead journal exists for a Night pass

**Prompt requirement 1 ("Journal exists") is not met.**

`src/farmbench/runner/phase-advance.ts#advanceSessionPhase` (L109) calls
`endPhase(...)` — which mutates state in memory through
`src/farmbench/engine/tick.ts#runTick` — and only afterwards calls
`commitSessionPhase` (`src/farmbench/runner/session-commit.ts#commitSessionPhase`,
L77) → `commitPhaseImpl` (`src/farmbench/persistence/run-store.ts`, L1408).
`PRAGMA journal_mode = WAL` (`run-store.ts`, L349) is SQLite's transaction
journal for the *commit*, not a record of the Night pass before mutation.
Observed: after the SIGKILL, the store had no row anywhere for the in-memory
Night tick (only 3 snapshots and 2 day-logs).

**Impact.** Durability rests entirely on determinism: the Night tick is re-run
from the last committed snapshot. Any non-deterministic or out-of-band Night
effect would be silently lost with no journal to replay.

**Fix (if the write-ahead contract is wanted):**
1. `src/farmbench/persistence/migrations.ts` — add version 12 creating
   `phase_journal (run_id, tick, phase, state TEXT CHECK(state IN ('started','committed')), payload_json, created_at)` plus an index on `(run_id, tick)`.
2. `src/farmbench/runner/phase-advance.ts#advanceSessionPhase` — before
   `endPhase(...)`, call a new `store.beginPhaseJournal(runId, tick, phase, payload)`;
   after `commitSessionPhase`, mark it `committed` (or delete it inside the same
   transaction in `commitPhaseImpl`).
3. `src/farmbench/persistence/run-store.ts` — expose
   `listPendingPhaseJournal(runId)` and clear/complete the row inside
   `commitPhaseImpl`; on resume, reject or finish a `started` row explicitly.
4. Update `lat.md/persistence.md` so the durability story names the journal.

**Alternative (cheaper, if the design is intentional):** record in
`lat.md/persistence.md` that the durability mechanism is atomic commit +
deterministic re-tick, and drop the "journal exists" acceptance criterion.

---

## F2 — Medium — `replay --resume` without `--until-day` verifies nothing

`src/farmbench/cli/commands/replay.ts#runReplayResume` (L253–257) sets
`resumeIndex = snapshots.length - 1` when `untilDay === undefined`, so
`resumeFrom` is the newest snapshot and `targetTick = run.state.clock.ticks` is
the same tick. `replayPerformed` is then `false` and `equal: true` compares a
state with itself.

**Observed:**
```
bun src/farmbench/cli.ts replay <recoveredDir> --resume --strict
→ resumeTick 4, verifiedTick 4, replayPerformed false, advancedPhases 0, equal true
```
An operator checking crash recovery after a SIGKILL can therefore get a green
"equal" without any replay having occurred.

**Fix:** in `runReplayResume`, when `untilDay === undefined`, either pick a
target older than the newest snapshot (e.g. `snapshots.length - 2`, replaying the
last committed phase), or return `exit 2` / a warning when no replay is
performed (`replayPerformed === false`) — and never report `equal: true`
against the same frame.

---

## F3 — Medium — No persisted marker distinguishing an interrupted Night pass

`run_meta.status` stays `'running'` whether the process died mid-Night or was
closed cleanly between phases; there is no `pending_phase` field. Recovery has
no way to tell whether the last Night pass was interrupted.

**Fix:** same journal as F1, or add `pending_phase_tick INTEGER`,
`pending_phase TEXT` to `run_meta` in a new migration, set them before the tick
and clear them in `commitPhaseImpl`; surface them in `readRun` / replay output.

---

## F4 — Low — Snapshot dedupe is a SELECT-then-INSERT over a non-unique index

`src/farmbench/persistence/migrations.ts` v10 creates
`idx_state_snapshot_dedup ON state_snapshot (run_id, tick, state_hash)` (not
`UNIQUE`), and `src/farmbench/persistence/snapshot-storage.ts#writeSnapshotImpl`
(L62) selects the existing row then inserts. Correctness currently depends on
the single-writer run lock (`src/farmbench/persistence/run-directory.ts`) plus
the enclosing transaction.

**Fix:** make the index `UNIQUE` (after a dedupe/backfill step) and switch the
insert to `INSERT … ON CONFLICT (run_id, tick, state_hash) DO NOTHING` + read-back,
mirroring the ledger/event dedupe.

---

## F5 — Low — `truncateRunAfter` resets append watermarks to 0

`src/farmbench/persistence/run-store.ts#truncateRunAfterImpl` (L1306) sets
`posting_watermark = 0, event_watermark = 0`, forcing a full ledger/event rescan
on the next commit (documented and idempotent, but O(n) per rollback).

**Fix:** restore the watermarks to the checkpointed state's
`ledger.postings.length` / `events.length` instead of 0 when the truncated state
is available to the caller.

---

## Info — `day_log.tick` stores the completed clock, not the produced tick

`advanceSessionPhase` commits `completedClock.ticks` (e.g. 0 and 1 for the
morning/afternoon commits that produce ticks 1 and 2; 2 for the Night commit
that produces tick 3). Deliberate, but the timeline can look off-by-one to an
operator; `lat.md/cli-and-operations.md#Replay and reporting` should state the
convention explicitly.

---

## Implementation status (2026-12-30)

Every finding from the original audit is now implemented and verified. The
original probe evidence above is preserved verbatim; the fixes below are
verified by the new regression suite
`tests/unit/persistence/phase-journal-replay.test.ts` and the migration/CLI
suites.

### F1 — High — Write-ahead phase journal — **Implemented and verified**

- `src/farmbench/persistence/migrations.ts` — migration **v12** creates
  `phase_journal (id, run_id, tick, phase, state CHECK IN ('started','committed'),
  payload_json, created_at)` with index `idx_phase_journal_run (run_id, tick)`
  and unique `idx_phase_journal_dedupe (run_id, tick, phase)`.
- `src/farmbench/persistence/run-store.ts` — new `RunStore` surface
  `beginPhaseJournal`, `discardPhaseJournal`, `listPhaseJournal`,
  `listPendingPhaseJournal` (and `PhaseJournalEntry`/`PhaseJournalState`
  types). `commitPhaseImpl` calls `settlePhaseJournalImpl` inside the same
  transaction, flipping the matching `started` row to `committed`.
- `src/farmbench/runner/phase-advance.ts#advanceSessionPhase` — records the
  marker **before** `endPhase` mutates state; if `endPhase` is a no-op (e.g.
  bankrupt clock freeze) the marker is discarded instead of left dangling.
- Evidence: `phase-journal > records a pass before mutation and settles it on
  commit` (night tick 3 row `committed`, `listPendingPhaseJournal` empty) and
  `leaves a started row for an interrupted pass and reports it on resume`.

### F2 — Medium — `replay --resume` without `--until-day` — **Implemented and verified**

- `src/farmbench/cli/commands/replay.ts#runReplayResume` — when `untilDay` is
  undefined, the verification target is the newest committed snapshot and the
  replay starts from the frame **before** it. A run with a single snapshot
  exits `2` with `replay --resume has no committed snapshot before the
  verification target to replay from` instead of self-comparing.
- The same guard applies to `--until-day` when the target is the first frame
  (`resumeIndex < 0` → exit 2).
- Evidence: `replay --resume without --until-day > replays the last committed
  frame instead of comparing it with itself` (`resumeTick 1`, `verifiedTick 2`,
  `replayPerformed true`, `equal true`); `rejects a run with a single snapshot
  rather than self-comparing` (exit 2). Existing `cli.test.ts` replay test
  still passes.

### F3 — Medium — No persisted marker for an interrupted pass — **Implemented and verified**

- Same `phase_journal` table as F1. `listPendingPhaseJournal` returns the
  `started` rows; `runReplayResume` surfaces them as `pendingPhaseJournal` in
  its JSON envelope so recovery output distinguishes an interrupted pass from a
  clean phase boundary.
- Evidence: the pending-resume test in
  `tests/unit/persistence/phase-journal-replay.test.ts` asserts the envelope
  contains `{tick: 2, phase: 'evening', state: 'started'}` while the resumed
  replay still reports `equal: true`.

### F4 — Low — Snapshot dedupe raced on a non-unique index — **Implemented and verified**

- `src/farmbench/persistence/migrations.ts` — v12 dedupes any legacy duplicate
  snapshot rows (and their dependent tasks/memory/grid rows) via
  `dedupeSnapshotRows` in `run-store.ts`, drops the non-unique index, and
  creates `UNIQUE INDEX idx_state_snapshot_dedup ON state_snapshot (run_id,
  tick, state_hash)`.
- `src/farmbench/persistence/snapshot-storage.ts#writeSnapshotImpl` — now
  `INSERT ... ON CONFLICT (run_id, tick, state_hash) DO NOTHING` plus read-back,
  instead of SELECT-then-INSERT.
- Evidence: `snapshot dedupe uniqueness > writeSnapshot is idempotent and the
  dedupe index rejects duplicates`; `migration-verification.test.ts` (15 tests)
  migrates every legacy version to v12.

### F5 — Low — `truncateRunAfter` zeroed the append watermarks — **Implemented and verified**

- `src/farmbench/persistence/run-store.ts#truncateRunAfterImpl` — reads the
  checkpoint snapshot's serialized state and sets `posting_watermark` /
  `event_watermark` to its `ledger.postings.length` / `events.length` (via
  `readSnapshotWatermarks`) instead of resetting to 0; also deletes
  `phase_journal` rows past the checkpoint tick.
- Evidence: `truncateRunAfter watermarks > restores the checkpoint snapshot
  ledger/event lengths`.

### Info — `day_log.tick` convention — **Implemented and verified**

- Documented in `lat.md/cli-and-operations.md#Replay and reporting` that
  `day_log.tick` records the completed clock tick of the producing pass, and in
  `lat.md/persistence.md#Run store` that the journal row is written before
  `endPhase`. `lat check` reports no errors for the touched documents (the 254
  reported errors are pre-existing findings in unrelated files from parallel
  work in the shared tree).

### Files changed

- `src/farmbench/persistence/migrations.ts`
- `src/farmbench/persistence/run-store.ts`
- `src/farmbench/persistence/snapshot-storage.ts`
- `src/farmbench/runner/phase-advance.ts`
- `src/farmbench/runner/dispatcher.ts` (`SessionPersistence` exposes the journal methods)
- `src/farmbench/cli/commands/replay.ts`
- `lat.md/persistence.md`, `lat.md/persistence-formats.md`, `lat.md/cli-and-operations.md`
- `tests/unit/persistence/phase-journal-replay.test.ts` (new)
- `tests/unit/persistence/run-store.test.ts` (schema version expectations 11 → 12)
- `tests/unit/runner/dispatcher.test.ts`, `tests/unit/runner/memory-scratchpad.test.ts` (mock store gains journal methods)
