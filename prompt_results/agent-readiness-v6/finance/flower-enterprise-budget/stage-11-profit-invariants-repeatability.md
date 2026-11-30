# Stage 11 — Profit, invariants and repeatability — flower budget

Verdict: **Not evidenced**. No fixed-seed flower season reconciliation of four cuts, cost stack, demand-capped sales, receivables and NAV exists; the helper is unwired and runtime is not re-probed.

## Evidence matrix

| Claim | Evidence class | Source symbol | Status |
|---|---|---|---|
| Balanced ledger and NAV reconciliation | source-verified | `postLedgerEntry`, `computeNav` | present |
| No flower season driver | source-verified | `runner/lifecycle-drivers*.ts` grep | gap |
| Scripted artifact scope | committed-artifact | deliverable README | dated evidence |

## Complete trace

| Gate | Trace |
|---|---|
| Public tool/action | full-season replay (not run) |
| Exact schema | n/a |
| Registration / availability | n/a |
| Handler | n/a |
| Engine mutation | n/a |
| Scheduler/Night caller | source-verified only |
| Persisted state / invariants | ledger/NAV |
| Observation / alert | n/a |
| Ledger / NAV settlement | balanced by construction |
| Exact source symbols | `postLedgerEntry`, `computeNav`, `assertStateInvariants` |
| Evidence class | source-verified / committed-artifact |

## Findings raised here
Economics-evidence gap; source-verified. Do not infer margin from scripted bunch/ac gross.
