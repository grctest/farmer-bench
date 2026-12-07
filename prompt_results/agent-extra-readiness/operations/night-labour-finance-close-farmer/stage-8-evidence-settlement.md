# Stage 8 - Evidence and settlement

Does a fixed-seed 365-day year show ordered passes and fail-closed review in the settled ledger and score?

## Evidence matrix

| Dimension | Result |
|---|---|
| Tool/schema | No dedicated tool; evidence is persisted ledger, task state, worker seam and score. |
| Registration/availability | All passes registered in the standard system set. |
| Handler | Real postings and state transitions. |
| Engine mutation | Ledger, wages payable, task status, worker seams. |
| Scheduler/Night caller | Every Night tick. |
| Persisted state/invariants | Balanced ledger; withholding invariant; canonical hash. |
| Observation/alert | Notices, backlog alert, obligations wall. |
| Ledger/NAV | Yes. |
| Source symbol | `src/farmbench/engine/labor-system.ts#createLaborSystem`; `src/farmbench/engine/finance-system.ts#createFinanceSystem`. |
| Evidence class | source-verified; runtime not re-probed. |

## Trace

Source shows the passes are ordered in the shipped composition and that the failure Night withholds pay. A fixed-seed year would settle these into the ledger and worker state deterministically (canonical hash + golden/reference checks, `README.md:3,47`), but this audit did not run it and cannot report realized values. Because the withholding decays after the failure Night (F16-1), a full year would not show a durable fail-closed hold, only a one-night one.

This stage is partially functional.
