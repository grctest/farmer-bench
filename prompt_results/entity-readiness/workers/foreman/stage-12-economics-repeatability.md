# Stage 12: Economics, profit, invariants and repeatability

## Auditor stance

Seed `farmbench-audit-049-foreman` (analysis only), ruleset `standard`, 365 days, second season for durability. **Stage verdict: Not verified economically.** Evidence: source-verified mechanics; no runtime run for this entity.

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Wages | `ROLE_WAGE_BAND.foreman` → machinery (`labour-management.ts:139-145`) | source-verified | hired wage band 1800–3200c/hr |
| Penalties/comp | `payrollPenaltyCents` (`:776`), `workersCompPremiumCents` (`:792`) | source-verified | late-pay compounding and premium |
| Morale retention | `resignationRisk` (`crew-morale.ts:13`) | source-verified | fatigue/late-pay attrition |
| Review throughput | `verifyTask` (`delegation.ts:221-324`), `advanceDelegationNight` (`:396-421`) | source-verified | delegated review changes critical-task closure |
| Ledger/NAV | `postLedgerEntry`/`scoreFarmRun` | source-verified | wages post once; NAV includes cash |
| Invariants | `assertStateInvariants` (`state/invariants.ts`) | source-verified | seam validation; no runtime check |
| Reference profitability | `README.md:3-5`, `CHANGELOG.md:5` | committed-artifact | scripted seeds 1–3 unprofitable; not foreman profitability |

## Complete trace

| Gate | Evidence |
|---|---|
| Exposed | Payroll, performance, delegation and work-order tools registered once. |
| Reachable | Foreman hired/promoted; policy granted through tool. |
| Executed | Night settles wages, advances performance/duties, scores critical work. |
| Effective | Review throughput and morale have persisted economic effects; failed critical work owner-only (FOR-01). |
| Observable/recoverable | `get_worker_performance`, `get_task_queue` publish throughput/backlog. |
| Settled/durable | Seams persist in source; durability not runtime-probed (FOR-04). |
| Repeatable/economical | Technical support source-verified; **economic viability not established** for foreman. |

## Stage-specific accounting (source-derived, not a run)

A foreman is paid from the machinery band (1800–3200c/hr) at Night, with `payrollPenaltyCents` compounding on lateness and `workersCompPremiumCents` on payroll. Delegated review can close more critical work than owner-only review, but failed critical work still requires the owner (FOR-01), bounding the throughput gain. Whether that gain exceeds wages plus penalties was not run.

## Stage findings and fixes

FOR-01 (Medium), FOR-04 (Medium), generic-reference caveat. See `findings-and-fixes.md`.

## Positive / negative regression scenarios

- Positive (authorized operator): fixed-seed 365-day run with a policy closes more critical tasks than owner-only and pays foreman wages once per night.
- Negative: without a policy, critical work fails closed; a failed critical review leaves wages withheld until owner action.
- Probe status: **not run**; no profitability claim.
