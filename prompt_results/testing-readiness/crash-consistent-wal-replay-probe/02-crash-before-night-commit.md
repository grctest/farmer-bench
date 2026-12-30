# 02 — Interruption point A: SIGKILL in the middle of a Night pass (before commit)

**Scenario:** `probes/scenario-night-crash.ts` → `probes/scenario-lib.ts`
**Evidence class:** `runtime-probed`

## Setup

1. `createRun({ seed: '1' })` → opening state (tick 0, day 1, morning).
2. `store.createRun(...)` → `run_opening` + initial snapshot.
3. `createSession(opening, undefined, { runId, store })`, then two
   `invokeTool(session, 'end_phase')` calls through the public dispatcher path:
   tick 1 (afternoon) and tick 2 (evening) are committed atomically.
4. `endPhase(session.run, session.systems, session.expectedSystems)` computes the
   Night tick (tick 3) **in memory**.
5. `process.kill(process.pid, 'SIGKILL')` — no transaction, no close.

## Observed state after the hard kill

Child exit: `signal = SIGKILL` (no graceful cleanup).

| Observation | Value |
|---|---|
| Latest committed snapshot | tick 2, day 1, **evening** (`state_hash` `12deb735…`) |
| Snapshot count | 3 (ticks 0, 1, 2) |
| Day-log rows | 2 (ticks 0, 1) |
| Ledger rows | 3 (`posting_watermark = 3`) |
| Night snapshot rows | 0 |
| In-memory Night tick (lost) | tick 3, canonical hash `a311d247…` |
| `readSnapshotStates` revalidation | 3/3 OK |

The in-memory Night mutation was never persisted: the crash left the store
exactly at the state of the previous commit, with **no partial rows and no
journal entry**.

## Recovery

Recovery follows the same code path as the CLI `replay --resume`
(`src/farmbench/cli/commands/replay.ts#runReplayResume`):

1. `openRunStore(dir/run.sqlite)` → `readRun` returns the tick-2 snapshot.
2. `restoreRun({ seed, catalogHash, state })` → `assertStateInvariants` passes.
3. `readLatestGridSnapshots(store.db, runId)` → restores the grid snapshot bound
   to the tick-2 snapshot (`F-001`).
4. `createSession(restored, ..., { gridSnapshots })` and one `end_phase`
   call advances tick 2 → tick 3 (night) → tick 4 (morning), committing both.
5. Resulting state: canonical `23f7d9e4a419af…` — **identical** to the
   uninterrupted clean run's tick-4 state.

## Interpretation

- The interrupted Night pass was re-applied once on replay: the Night's 16
  ledger postings (`POST-000004` … `POST-000019`) are present exactly once.
- Nothing was lost (`no lost pass`) and nothing was duplicated
  (`exactly-once`); the state hash equals the clean run.
- This works because the Night tick is deterministic (seeded RNG, fixed system
  order; `lat.md/simulation.md#Determinism`, `lat.md/finance-night.md`) and the
  last committed snapshot is the exact pre-Night state. It does **not** rely on
  a write-ahead journal — see [01-atomic-commit-and-wal.md](01-atomic-commit-and-wal.md).

## Score effect

`scoreFarmRun(opening, terminal, 'completed')` on the recovered state equals the
clean run's score exactly (terminal NAV `22,056,774` cents). No score drift.
