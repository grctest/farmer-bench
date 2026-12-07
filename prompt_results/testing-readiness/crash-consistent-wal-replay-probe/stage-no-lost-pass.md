# Stage: no lost pass

## Claim under test

"A pass interrupted before commit is applied once on replay, not silently skipped."

## Evidence matrix

| Axis | Evidence |
| --- | --- |
| Tool/schema | Reopen reads the newest snapshot/day logs (`RunStore.readSnapshotStates`, `listDayLogs`). |
| Registration/availability | Replay/resume paths: `src/farmbench/cli/commands/replay.ts#runReplayResume`. |
| Handler | On resume, `end_phase` is invoked until the target tick (`replay.ts:242-248`). |
| Engine mutation | Resumed state is advanced by the same deterministic tick systems. |
| Scheduler/Night caller | Because the interrupted pass never committed, the clock did not advance past it, so replay re-executes it. |
| Persisted state/invariants | `commitPhase` writes snapshot at night/year/tick-0 in nightly mode; day logs cover intra-day (`run-store.ts:1194-1200`). |
| Observation/alert | `runReplayResume` reports `equal` vs the uninterrupted state hash (`replay.ts:249-274`). |
| Ledger/NAV | Re-execution converges with the retained content-addressed rows. |
| Source symbol | `src/farmbench/cli/commands/replay.ts#runReplayResume`. |
| Evidence class | source-verified |

## Trace

1. A hard kill mid-pass means no commit, so durable state is the previous snapshot.
2. Reopen restores that snapshot and the grid records (`replay.ts:214-232`).
3. Resume advances phases deterministically to the target tick.
4. The final `stateHash` is compared to the recorded uninterrupted hash; a mismatch is
   surfaced as `equal:false` and is a hard failure only under `--strict`
   (`replay.ts:25-27`, `274`).

## Verdict

Satisfied by deterministic re-execution. There is no journal to "replay", but the pass is
applied, not silently skipped.
