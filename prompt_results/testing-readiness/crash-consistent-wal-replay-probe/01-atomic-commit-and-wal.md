# 01 — Does a write-ahead journal exist before the Night pass mutates state?

**Interruption-point theme: requirement 1 ("Journal exists").**
Evidence class: `runtime-probed` (scenario A/B/C) + `source-verified`.

## What the docs claim

- `lat.md/persistence.md#Run store`: `commitPhase` "writes day-log, snapshot,
  transcript and grid rows in one transaction"; writers enable WAL with
  `synchronous = FULL`.
- `lat.md/persistence-formats.md#Atomic writes`: manifests/archives go through
  `writeFileAtomic` (temp + fsync + rename).
- `lat.md/finance-night.md`: the Night composer runs a fixed, hash-ordered
  sequence of state-to-state passes in memory.

None of these documents promises a *write-ahead journal of the Night pass*
before state mutation. That is the gap checked here.

## Source reality

| Seam | Symbol | Behaviour |
|---|---|---|
| Tick | `src/farmbench/engine/tick.ts#runTick` (L83) | Advances the clock, then runs every system in memory. No persistence call. |
| Phase advance | `src/farmbench/runner/phase-advance.ts#advanceSessionPhase` (L109) | Calls `endPhase(...)` (mutates state in memory), **then** calls `commitSessionPhase(...)`. |
| Commit | `src/farmbench/runner/session-commit.ts#commitSessionPhase` (L77) | Calls `store.commitPhase(...)` once, after the new state exists. |
| Transaction | `src/farmbench/persistence/run-store.ts#commitPhaseImpl` (L1408) | Single `db.transaction` writing `day_log`, `state_snapshot` (which also writes ledger/events/tasks/memory/grid), transcript, then prunes. |
| WAL | `src/farmbench/persistence/run-store.ts` (L349, L350) | `PRAGMA journal_mode = WAL`, `PRAGMA synchronous = FULL` — SQLite's own rollback/redo journal for the commit transaction, not a Night-pass journal. |

The persisted schema (`src/farmbench/persistence/migrations.ts`) contains only:
`run_meta`, `state_snapshot`, `ledger`, `events`, `tasks`, `memory_snapshot`,
`day_log`, `inference_request`, `run_score`, `transcript_entry`,
`provider_turn`, `run_opening`, `grid_snapshot`, `sqlite_sequence`.
**No journal / pending-pass / intent table exists.**

## Observed evidence (runtime)

After scenario A (SIGKILL after the Night tick mutated in memory, before
`commitPhase`), the reopened store reported:

- tables present: the 13 above (no journal table)
- `state_snapshot` ticks: `0/morning`, `1/afternoon`, `2/evening` only
- `day_log` rows: 2 (ticks 0 and 1); **no row for the interrupted pass**
- ledger rows: 3 (the pre-Night state); `posting_watermark = 3`
- `readSnapshotStates` revalidated all 3 rows

The in-memory Night tick (tick 3, canonical hash
`a311d247cf448a01f4fae5c653eaf103ad4be87bc60ca53f11d2141a9744be2d`) left **no
durable trace anywhere**. Its effect was later recreated by re-running the
tick deterministically from the tick-2 snapshot (see `02-replay-and-exactly-once.md`).

## Conclusion

**Requirement 1 is not met.** The durability story is: *atomic commit of the
post-tick state + deterministic re-tick from the last committed snapshot*. SQLite
WAL protects the commit from partial writes (verified in
`03-crash-mid-commit-transaction.md`), but there is no write-ahead record of a
Night pass before it mutates state — so the prompt's "replay the journal"
framing does not match the implemented mechanism. Ranked in
[findings-and-fixes.md](findings-and-fixes.md) as F1 (High for the stated
requirement; no state corruption observed).
