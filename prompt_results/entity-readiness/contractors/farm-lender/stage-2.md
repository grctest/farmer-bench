# Stage 2: What it does vs what it only records

Checks that package status, covenant breaches and pledges change real terms and sale eligibility.

## Complete trace

| Element | Current source state |
|---|---|
| Public tool / action | `financeCreditToolEntries`: `request_credit`, `file_lender_package`, `pledge_collateral`, `release_lien`, `pay_off_lien`, `record_credit_denial`, `record_returned_payment`, `clear_supplier_hold` plus aliases `record_collateral_pledge`/`record_lien_release`; also `get_credit_status`/`get_lender_status`. |
| Exported schema | Most credit tools are generated schemas with fallback keys; `file_lender_package` and `clear_supplier_hold` use `schemaWithExtraArgs` (`finance-credit.ts:492,1034`) to add `projectionArtifactId` and hold-clear keys. |
| Registration / availability | Each entry spread once into `TOOL_REGISTRY`; `TOOL_BY_NAME` duplicate guard; credit tools are in the `finance` domain with no livestock prerequisite. |
| Handler | `src/farmbench/tools/registry/finance-credit.ts#financeCreditToolEntries`; engine authority `src/farmbench/engine/lender.ts`. |
| Engine mutation | Pledges/liens are application markers on `programsState.applications`; `checkLenderCovenants` posts waiver fees and step-up funds; `request_credit` posts guarantee fees and schedules disbursements. |
| Scheduler / Night caller | `src/farmbench/engine/finance/lending-night.ts#covenantsNight` calls `checkLenderCovenants(next, clock, computeNav(next).total)` (`:163`); interest accrual and settlement sweeps run in the same composer. |
| Persisted state / invariants | `programsState.applications` markers, `finance.termLoans`, `programsState.funds['lender_spread_step_up_pts']`; validated by `assertLeverageState`/`assertComplianceState` from `assertStateInvariants`. |
| Observation / alert | `get_credit_status` and `get_lender_status` publish package status, covenants, standing band, deadlines and enabling tools; `upcomingObligationItems` publishes the payable wall. |
| Ledger / NAV settlement | `postLedgerEntry` posts guarantee fee, waiver fee, returned-payment fee and reinstatement fee with balanced pairs; cash recomputed from ledger; `scoreFarmRun` counts liabilities. |
| Exact source symbols | `lender.ts#lenderPackageStatus#operatingLineLimit#checkLenderCovenants#lienSaleGuard`; `finance-credit.ts#file_lender_package`; `core/errors.ts#SALE_REQUIRES_LIEN_RELEASE` |

## Stage-specific reality

`lenderPackageStatus` feeds `operatingLineLimit` (0.8 limit + 1 spread point when incomplete, `lender.ts:239-266`); `checkLenderCovenants` writes `lender_spread_step_up_pts` and waiver markers and posts a 25,000c fee (`lender.ts:795-930`); `lienSaleGuard` returns `SALE_REQUIRES_LIEN_RELEASE` and is called from market-system, logistics, machinery, leases, manure, diversification and spot-sale outlets. `file_lender_package` requires a verified accountant projection artifact rather than a bare document name (`finance-credit.ts:486-545`) — M-2.

## Evidence matrix

| Claim | Source symbol / citation | Evidence class | Gate result |
|---|---|---|---|
| Incomplete package changes limit/spread | lender.ts:239-266 | source-verified | full |
| Breach changes terms and posts fee | lender.ts:795-930 | source-verified | full |
| Pledge blocks sale at multiple outlets | repo-wide lienSaleGuard callers | source-verified | full |
| Six documents self-fileable | finance-credit.ts:504-545 | source-verified | partial — M-2 |

## Gate assessment

| Gate | Status |
|---|---|
| Exposed | full |
| Reachable | full |
| Executed | full |
| Effective | full |
| Observable | full |
| Settled | full |
| Repeatable | source-only |

## Findings

M-2

## Stage verdict

Core terms and sale gates are consequential; the projection document is an added paid dependency.

Evidence class legend: **source-verified** = read directly from current `src/`;
**source-derived** = arithmetic/control-flow derived from source but not executed;
**committed-artifact** = dated artifact, not proof of today's behavior;
**runtime-probed** = not performed in this audit (no dispatcher probe authorized).
