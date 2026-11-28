# Stage 12: Economics, profit, invariants and repeatability

## Auditor stance

Seed `farmbench-audit-049-operator` (analysis only), ruleset `standard`, 365 days, second season for persistence. **Stage verdict: Not verified economically.** Evidence: source-verified mechanics plus fix commits; no runtime run for this entity.

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Wages and overtime | `ROLE_WAGE_BAND.operator` → machinery (`labour-management.ts:139-145`), `updateWorkerDay` (`labor.ts:112-132`), three fixed call sites (OPE-03) | source-verified + committed-artifact | 1800–3200¢, 1.5x overtime once |
| Penalties/comp/no-show | `payrollPenaltyCents`, `workersCompPremiumCents`, `noShowProbFor` | source-verified | priced losses applied |
| Losses against work done | `OPERATOR_EXHAUSTED`/injury gates, cold-start & calibration penalties (`machinery-system.ts`) | source-verified | blocked/delayed work has economic effect |
| Ledger/NAV | `postLedgerEntry`/`scoreFarmRun` | source-verified | wages post once; NAV includes cash |
| Invariants | `assertStateInvariants` (`state/invariants.ts`) | source-verified | seam validation; no runtime check |
| Reference profitability | `README.md:3-5`, `CHANGELOG.md:5` | committed-artifact | scripted seeds 1–3 unprofitable; not operator profitability |

## Complete trace

| Gate | Evidence |
|---|---|
| Exposed | Payroll, workforce, scheduling and work-order tools registered once. |
| Reachable | Operators hired as default capacity; certs/skill earned over the season. |
| Executed | Night settles wages with the catalog multiplier on all paths after OPE-03 fix. |
| Effective | Wage bounds prevent cash manipulation; penalties/comp/overtime change cash and NAV. |
| Observable/recoverable | Status/observation disclose wage, fatigue, certs and blocked work. |
| Settled/durable | Seams persist in source; durability not runtime-probed. |
| Repeatable/economical | Technical support source-verified; **economic viability not established** for the operator entity. |

## Stage-specific accounting (source-derived, not a run)

An operator hired at the machinery band (1800–3200¢/hr) accrues regular pay plus 1.5x for hours above shift on all three mutation paths (`labor-system.ts:894`, `machinery-configure.ts:632`, `field-work.ts:826` after commit `b22a8a34`). `payrollPenaltyCents` compounds on late payroll and `workersCompPremiumCents` adds cover; no-show/injury remove capacity without pay. Whether completed work revenue exceeds these costs was not run.

## Stage findings and fixes

OPE-01 (Low), generic-reference caveat. OPE-02/OPE-03 resolved. See `findings-and-fixes.md`.

## Positive / negative regression scenarios

- Positive (authorized operator): fixed-seed 365-day run pays operator wages once per night with correct overtime and stable NAV across the year boundary.
- Negative: uncertified spray or over-cap hours leave cash unchanged; a missing cert does not mint or siphon cash.
- Probe status: **not run**; no profitability claim.
