# Stage 2 - Command exposure

Are the release commands registered and routed from a fixed-seed run?

## Evidence matrix

| Field | Result |
|---|---|
| Tool/schema | `RELEASE_COMMANDS` (`release.ts:118-190`). |
| Registration/availability | Executed in order by `runReleaseWorkflow` (`release.ts:290-301`). |
| Handler | `bun scripts/release.ts` entry point (`release.ts:546-568`). |
| Engine mutation | None directly; steps run the farmbench CLI and scripts. |
| Scheduler/Night caller | `smoke` step runs `farmbench smoke --seed 1` (`release.ts:186-189`). |
| Persisted state/invariants | `dist/*` artifacts. |
| Observation/alert | First failing step sets `blockedBy` (`release.ts:294-297`). |
| Ledger/NAV | None. |
| Source symbol | `scripts/release.ts#RELEASE_COMMANDS`, `#runReleaseWorkflow` |
| Evidence class | source-verified |

## Trace

`RELEASE_COMMANDS` is not a metadata-only list: `runReleaseWorkflow` iterates it and executes
each entry, including `validity-gates --collect`, `farmbench publish`, `nightly-gate` and the
seed-1 smoke run. Fully functional.

## Result

Functional.
