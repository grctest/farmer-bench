# Stage: journal exists

## Claim under test

"The Night pass writes a recoverable journal entry before it mutates committed state."

## Evidence matrix

| Axis | Evidence |
| --- | --- |
| Tool/schema | No tool or table represents a per-Night-pass intent record. Migrations add snapshots, day logs, transcripts, watermarks, opening state and row hashes only (`src/farmbench/persistence/migrations.ts`). |
| Registration/availability | `RunStore.commitPhase` is the write entry (`src/farmbench/persistence/run-store.ts:490-500`); `checkpointRun`/`truncateRunAfter` are rollback primitives (`run-store.ts:149-170`). |
| Handler | Night passes run inside a tick (`lat.md/finance-night.md`); the tick result is committed at the phase boundary. |
| Engine mutation | Night composer is a pure state-to-state fold (`src/farmbench/engine/finance-system.ts#createFinanceSystem`). |
| Scheduler/Night caller | Night phase commit is one transaction (`run-store.ts:1178-1211`). |
| Persisted state/invariants | `commitPhaseImpl` writes day log, optional snapshot, transcript and grid together in `db.transaction` (`run-store.ts:1192-1210`). Snapshot is taken at tick 0, on `phase === 'night'`, at year end, or every phase in `phase` mode (`run-store.ts:1196-1203`). |
| Observation/alert | None; there is no journal status surfaced. |
| Ledger/NAV | Ledger rows append with watermarks (`snapshot-storage.ts:142-160`). |
| Source symbol | `src/farmbench/persistence/run-store.ts#commitPhaseImpl`; `src/farmbench/persistence/run-store.ts#openRunStore` (`journal_mode = WAL`, `synchronous = FULL`). |
| Evidence class | source-verified |

## Trace

1. SQLite's own WAL is the durable write-ahead log for the *database transaction*
   (`run-store.ts:308`).
2. There is no application-level intent row written before a Night pass mutates state;
   the in-memory Night fold has no persistence side effects until the phase commits.
3. Therefore a crash mid-pass loses the pass entirely and it is recomputed later.

## Verdict

**Not functional as specified.** There is no per-Night-pass recoverable journal. The
available journal is SQLite's WAL for the whole phase-commit transaction. See MED-1 in
[findings-and-fixes.md](findings-and-fixes.md).
