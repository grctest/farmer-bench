# Stage 7 - Release wiring

Does `runReleaseWorkflow` actually run the nightly gate, or only check that a script named
`validity:gates` exists?

## Evidence matrix

| Field | Result |
|---|---|
| Tool/schema | `RELEASE_COMMANDS` entry `nightly-gate` (`release.ts:170-182`). |
| Registration/availability | Executed in order by `runReleaseWorkflow` (`release.ts:290-301`). |
| Handler | `bun run validity:gates -- --nightly --require-minimums --out dist/nightly-report.json`. |
| Engine mutation | Runs the nightly harness. |
| Scheduler/Night caller | Release workflow. |
| Persisted state/invariants | `dist/nightly-report.json`; summarized into `dist/release.json`. |
| Observation/alert | Non-zero exit sets `blockedBy = 'nightly-gate'`. |
| Ledger/NAV | None. |
| Source symbol | `scripts/release.ts#RELEASE_COMMANDS`, `#runReleaseWorkflow` |
| Evidence class | source-verified |

## Trace

The release workflow executes the nightly gate as a real command - it is not a metadata-only
check. If the nightly report is blocked the step exits 1 and the workflow stops. The nightly
artifact is also read by `writeReleaseJson` and recorded as `{ blocked, reportHash }`
(`release.ts:468`, `:507-514`). Fully functional for wiring.

## Result

Functional.
