# Stage 1 — Orientation

Does the agent see the budgets and the committed baseline?

## Evidence matrix

| Question | Answer | Source |
| --- | --- | --- |
| Budgets published? | Yes: tick 50 ms, observation 25 ms, dispatch 100 ms, provider_day 120000 ms, catalog_load 2000 ms, scoring 50 ms | `src/farmbench/validity/performance.ts:34-49` |
| Baseline published? | Yes: `local-reference-v1`, `toleranceMultiplier` 3, per-label `expectedP95Ms` | `src/farmbench/validity/performance.ts:592-605` |
| Documented? | Yes | `lat.md/validity.md#Calibration and performance`, `lat.md/validity.md#Performance profile evidence` |

## Trace

- Tool/schema: `PerformanceBudget`, `PerformanceProfile`.
- Registration/availability: exported from the validity module.
- Handler / engine mutation / scheduler: not applicable.
- Persisted state/invariants: budgets and baseline are constants.
- Observation/alert: surfaced in the `--profile`/`--self-check` JSON.
- Ledger/NAV: not applicable.
- Source symbol: `src/farmbench/validity/performance.ts#PERFORMANCE_BUDGETS`.
- Evidence class: source-verified.

Verdict: **Fully functional**.
