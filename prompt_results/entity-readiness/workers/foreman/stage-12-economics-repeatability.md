# Stage 12 — Economics, profit, invariants and repeatability

Scope: reconcile a foreman season through wages, penalties, comp and morale retention; report support and economics separately. `source-verified` mechanics; no runtime run.

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Wages | `ROLE_WAGE_BAND.foreman = 'machinery'` (`labour-management.ts:139-145`) | source-verified | 1800–3200¢/hr |
| Penalties/comp | `payrollPenaltyCents`, `workersCompPremiumCents` (`labour-management.ts`) | source-verified | late compounding and premium |
| Morale retention | `resignationRisk` (`crew-morale.ts`) | source-verified | fatigue/late-pay attrition |
| Review throughput | `verifyTask` (`delegation.ts:221-324`), `advanceDelegationNight` | source-verified | delegated review closes critical work |
| Ledger/NAV | `postLedgerEntry`, `scoreFarmRun` | source-verified | wages post once; NAV includes cash |
| Invariants | `assertStateInvariants` | source-verified | seam validation; no runtime check |
| Reference profitability | `README.md`, `CHANGELOG.md` | committed-artifact | scripted seeds are dated, not foreman economics |

## Complete trace

| Field | Value / source symbol |
|---|---|
| Public tool/action + schema | payroll, performance, delegation, work-order tools |
| Registration / availability | respective registries |
| Handler | dispatcher → wage/performance/delegation handlers |
| Engine mutation | Night settles wages, advances performance/duties, scores critical work |
| Scheduler/Night caller | `createLaborSystem` Night pass |
| Persisted state / invariants | seams persist in source; durability not runtime-probed (FOR-04) |
| Observation / alert | `get_worker_performance`, `get_task_queue` publish throughput/backlog |
| Ledger/NAV settlement | one wage posting per settlement; comp claims posted at Night |
| Evidence class | source-verified mechanics; economic result unproven |

## Stage-specific accounting (source-derived, not a run)

A foreman is paid from the machinery band at Night, with `payrollPenaltyCents` compounding on lateness and `workersCompPremiumCents` on payroll. Delegated review can close more critical work than owner-only review, but failed critical work still requires the owner (FOR-01), bounding the gain. Whether that gain exceeds wages plus penalties was not run.

## Findings

FOR-01 (Medium), FOR-04 (Medium), generic-reference caveat. See `findings-and-fixes.md`.

## Regression scenarios

- Positive (authorized operator): fixed-seed 365-day run with a policy closes more critical tasks than owner-only and pays wages once per night.
- Negative: without a policy critical work fails closed; failed critical review leaves wages withheld until owner action.
- Probe status: **not run**; no profitability claim.

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **partially functional** in current source; current symbol(s) verified: `FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE`, `MAX_SPEND_AUTHORITY_CENTS`. Open finding(s) carried here: `FOR-04`. No runtime provider or full suite was run.
