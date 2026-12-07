# Stage 4 - Independent recompute

Trace `computeReferenceAttempts`. Are the numbers derived from the seed and artifact, not copied from an assertion?

## What the loop expects

The function should run the shipped driver for each committed seed and read NAV/profit/outcome/hash/lots from the run result.

## Evidence matrix

| Stage gate | Status | Evidence |
|---|---|---|
| Exposed | Pass | Exported (`scripts/reference-year-common.ts:22`). |
| Reachable | Pass | Called by generator (`reference-year.ts:24`) and checker (`check-reference-year.ts:118`). |
| Executed | Pass | Source trace. |
| Effective | Pass | Each seed runs `runScriptedFarmYears(seed, years, 'dispatcher', undefined, { allFields: true })` and the fields come from `result.score` / `result.harvestedCropLots` / `result.finalHash` (`reference-year-common.ts:37-57`). |
| Observable/recoverable | Pass | Returned object is logged/diffed. |
| Settled/durable | Pass | Pure computation over the driver. |
| Repeatable/economical | Partial | Full runs are expensive; not measured. |

## Per-stage trace

- Tool/schema: `computeReferenceAttempts()`.
- Registration/availability: `reference-year-common.ts`.
- Handler: shared function.
- Engine mutation: none persisted.
- Scheduler/Night caller: dispatcher-driven season.
- Persisted state/invariants: none.
- Observation/alert: returned attempts.
- Ledger/NAV: `openingNavCents: result.score.opening.total`, `terminalNavCents: result.score.terminal.total`.

## Verdict

Fully functional. It is the single source of recomputed numbers, shared by generation and checking, so the checker cannot compare the artifact to itself.
