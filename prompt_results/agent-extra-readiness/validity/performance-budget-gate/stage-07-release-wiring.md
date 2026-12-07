# Stage 7 — Release wiring

Is any performance/calibration failure part of `validityReleaseReport` or
`scripts/release.ts#runReleaseWorkflow`?

## Evidence matrix

| Gate | In release path? | Where |
| --- | --- | --- |
| Baseline p95 / parity | Yes | `runCollection` `publishable` (`scripts/validity-gates.ts:667-668`) |
| Calibration acceptance | Yes | `calibration-report` command + exit code (`scripts/release.ts:129-139`) |
| Per-budget suite | **No** | only `--self-check` |
| `validityReleaseReport` itself contains performance? | No — performance is not a V1–V9 gate; parity is checked beside the report | `scripts/validity-gates.ts:665-668` |

## Trace

- Tool/schema: `RELEASE_COMMANDS`.
- Registration/availability: ordered command list.
- Handler: `runReleaseWorkflow` (`scripts/release.ts:193`).
- Engine mutation: none.
- Scheduler/Night caller: none.
- Persisted state/invariants: `blockedBy` on first nonzero step
  (`scripts/release.ts:294-297`); `release-evidence` if the collection artifact
  is not publishable (`:303-312`).
- Observation/alert: `ReleaseWorkflowResult.blockedBy`.
- Ledger/NAV: not applicable.
- Source symbol: `scripts/release.ts#RELEASE_COMMANDS`.
- Evidence class: source-verified.

Verdict: **Partially functional**. Baseline/calibration are wired; the budget
suite is not.
