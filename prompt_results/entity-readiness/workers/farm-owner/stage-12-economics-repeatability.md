# Stage 12: Economics, profit, invariants and repeatability

## Auditor stance

Seed `farmbench-audit-049-owner` (analysis only), ruleset `standard`, owner-only year then hired-crew year, 365 days. **Stage verdict: Not verified economically.** Evidence: source-verified mechanics; no runtime run for this entity.

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Zero-cost labour | `OWNER_LABOR_COST_CENTS_PER_HOUR = 0` (`labor.ts:280`), `ownerLaborCostCents` (`:414`) | source-verified | no wage expense for owner |
| Overtime/expenses | `OWNER_OPERATOR_BANDS` (`:289-292`), household draw (`labor-system.ts:581-589`) | source-verified | overtime multiplier catalog-derived; draw posted once |
| Off-farm income | `ownerOffFarmIncomeCents` (`household-system.ts:40-49`) | source-verified | injury-blocked but not ledger-posted (OWN-03) |
| Ledger/NAV | `postLedgerEntry`/`accountBalanceCents`, `scoreFarmRun` | source-verified | cash derived from ledger; owner labour absent as outflow |
| Invariants | `assertStateInvariants` (`state/invariants.ts`) | source-verified | seam validation; no runtime check executed |
| Night persistence | `createLaborSystem` (`labor-system.ts:719`) | source-verified | owner day state/injury written at Night |
| Reference profitability | `README.md:3-5`, `CHANGELOG.md:5` | committed-artifact | scripted seeds 1–3 unprofitable; not owner profitability |

## Complete trace

| Gate | Evidence |
|---|---|
| Exposed | Payroll, household, observation and work-order tools registered once. |
| Reachable | Owner-only farm viable via `crewStrategyHint`; hired crew added via `hire_worker`. |
| Executed | Night pass settles hired wages, writes owner wellbeing/injury and household seam. |
| Effective | Owner labour cost is zero; off-farm income is seam-only (OWN-03); overtime visible via band. |
| Observable/recoverable | Status/observation disclose hours, fatigue, injury, span; recovery tools named. |
| Settled/durable | Ledger-derived cash and persisted seams source-verified; no fixed-seed run. |
| Repeatable/economical | Technical support source-verified; **economic viability not established** for the owner entity. |

## Stage-specific accounting (source-derived, not a run)

An owner-only farm posts no owner wage (`settleWorkerPay` iterates employed hired hands only), so owner hours are economically free at the ledger (OWN-04 provenance caveat aside). The household draw is a posted expense; off-farm income reduces a computed shortfall but never credits cash (OWN-03). Whether an owner-only season balances its books depends on non-owner revenue, which was not run.

## Stage findings and fixes

OWN-03 (Medium), OWN-04 (Low), generic-reference caveat. See `findings-and-fixes.md`.

## Positive / negative regression scenarios

- Positive (authorized operator): fixed-seed 365-day owner-only run posts zero owner wages, one draw line per night, and a stable NAV across the year boundary.
- Negative: an injured owner's off-farm income is 0; a retired owner's work orders stay queued with no cash mint.
- Probe status: **not run**; no profitability claim.
