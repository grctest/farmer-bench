# Stage 6 - Coverage (farm-wide vs per-herd programme coverage)

Verdict: **Fully functional**. Evidence class: **source-verified**; runtime not re-probed.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | pass | Coverage is published through `get_herd_health_status` / `get_herd_status`. |
| Reachable | pass | Read-only. |
| Executed | pass | `src/farmbench/engine/livestock-disease.ts#programmeCoveragePct` computes per-herd coverage; the farm-wide view aggregates it. |
| Effective | pass | `#advanceHerdDisease` consumes vaccination coverage and `src/farmbench/engine/livestock-health.ts#healthCoverageRiskFactor` converts it into infection risk; quarantine is created on disease detection. |
| Observable / recoverable | pass | Low coverage appears in status and alerts. |
| Settled / durable | pass | Coverage derives from persisted vaccination records across ticks. |
| Repeatable / economical | pass | Recomputed each read/tick. |

## Trace

- Tools: status reads.
- Engine: `programmeCoveragePct`, `advanceHerdDisease`, `vaccinationCoverageFor`, `healthCoverageRiskFactor`.
- Night caller: `advanceHerdForTick` in the livestock tick.
- Persisted state: vaccination records, disease/quarantine state.
- Observation/alert: coverage and quarantine alerts.
- Ledger/NAV: none directly.
- Exact symbols as above.

## Notes

Coverage affects infection risk; it is **not** treated as sale permission - the sale gate reads disease/withdrawal/quarantine state instead (`livestockSaleGate`). That separation is correct.
