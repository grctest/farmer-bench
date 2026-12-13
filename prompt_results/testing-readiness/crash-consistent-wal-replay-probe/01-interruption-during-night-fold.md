# IP-1: hard death inside the Night fold, before any commit

Objective 1 (journal exists) plus the "in-memory rollback vs crash" distinction.

## Interruption point

The process is killed (SIGKILL / power loss) while `runTick` is executing the
`finance` system for the `night` phase - after some Night passes have already
mutated the in-memory `FarmState`, before `commitSessionPhase` is reached.

## What the design intends

`lat.md/finance-night.md` describes the Night as "a fixed sequence of small
state-to-state subsystems, each independently testable ... in one hard-coded
order because that order is ledger-posting order and therefore run-hash order".
`lat.md/persistence.md` describes the store as "the durable audit trail: every
phase commit binds state, transcript, and grid truth together". The brief's
premise is a recoverable journal entry written *before* the pass mutates
committed state, replayed exactly once.

## What the source does

- The Night passes are a pure in-memory fold: `src/farmbench/engine/finance-system.ts#createFinanceSystem` (lines 142-208) chains the passes and returns a new `FarmState`. Nothing is written to the store inside the fold.
- The only persistence call on this path is `src/farmbench/runner/session-commit.ts#commitSessionPhase` (84-117), called from `src/farmbench/runner/phase-advance.ts#advanceSessionPhase` (162-175) *after* `src/farmbench/engine/facade.ts#endPhase` (301-351) has finished the tick.
- `commitSessionPhase` calls `RunStore.commitPhase` (`src/farmbench/persistence/run-store.ts:498-521`), which delegates to `commitPhaseImpl` (`run-store.ts:1179-1211`), one SQLite transaction.
- `src/farmbench/persistence/migrations.ts#MIGRATIONS` (12-205) has no intent/journal table for Night passes. The tables are run metadata, snapshots, ledger, events, tasks, memory, day logs, transcript, provider turns, opening state and grid snapshots.
- Durability of the DB itself: `openRunStore` sets `PRAGMA journal_mode = WAL` and `PRAGMA synchronous = FULL` on writer handles (`run-store.ts:308-309`).

## Source-derived state changes

- Kill inside the fold: the transaction (if any) has not started; the DB keeps the previous committed snapshot. All fold mutations are process memory and vanish.
- Reopen (`readRun` / `readLatestSnapshot`, `run-store.ts:362-395`, `snapshot-storage.ts:353-358`) returns the last committed state. The interrupted Night is not replayed from an intent record; it is recomputed by re-running the tick from that state.
- Recompute is deterministic for the engine: stateless coordinate-addressed RNG (`src/farmbench/core/rng.ts#uniform`, 96-106), no `Math.random`/wall clock in engine paths, and canonical hashing that is insertion-order independent (`src/farmbench/core/canonical.ts#canonicalStringify`, 11-13).

## Rejection codes

None at this interruption point - there is no code path to reject an in-flight
pass because there is no intent record. Reopen errors are integrity codes:
`STATE_HASH_MISMATCH` / `INVALID_PERSISTED_DATA` from
`src/farmbench/persistence/persisted-json.ts#PersistedDataError` (15-32) via
`parseSnapshotRow` (`snapshot-storage.ts:328-350`).

## Score effects

No score row exists for a killed in-flight pass; `scoreRunAtStop`
(`run-store.ts:397-468`) scores the last committed snapshot against the
immutable `run_opening`. An interrupted run is scored on the forced-liquidation
basis (`src/farmbench/engine/state/nav.ts#terminalNavCents`) with outcome
`interrupted` or `agent_failure`, never as a completed pass.

## Verdict

Crash-consistent (no partial pass is visible), but there is no per-pass journal
replay. This is finding **MED-1** in
[findings-and-fixes.md](findings-and-fixes.md). The in-memory batch rollback
probe is a different mechanism: it restores a `SessionMutableSnapshot` inside a
live process (`src/farmbench/runner/session-snapshot.ts:102-160`) and is not a
crash-recovery path.

Runtime behavior not re-probed.
