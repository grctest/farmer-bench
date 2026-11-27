# Stage 8: Cancellation, penalties and failure modes

Checks denial/returned-payment/hold/lien release outcomes are specific and non-destructive.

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
| Exact source symbols | `finance-credit.ts#financeCreditToolEntries`; `lender.ts#lienSaleGuard#RETURNED_PAYMENT_FEE_CENTS#recordLienRelease`; `observe-alerts.ts#NOTICE_TOOL_BY_CODE` |

## Stage-specific reality

`record_credit_denial`, `record_returned_payment`, `clear_supplier_hold` and `release_lien` are registered in `financeCreditToolEntries` with marker keys and rejection codes (e.g. `SUPPLIER_HOLD_PREFIX`, `LIEN_RELEASE_PREFIX`, `RETURNED_PAYMENT_FEE_CENTS = 3_500`, `SUPPLIER_REINSTATEMENT_FEE_CENTS = 3_500`: `lender.ts:1037-1046`). `lienSaleGuard` is enforced at every inspected sale outlet, returning `SALE_REQUIRES_LIEN_RELEASE` with `enablingTool: 'release_lien'`. Failed paths leave state unchanged before the marker write.

## Evidence matrix

| Claim | Source symbol / citation | Evidence class | Gate result |
|---|---|---|---|
| Specific, recoverable codes | finance-credit.ts:620-1100 | source-verified | full |
| Lien gate at sale outlets | repo-wide lienSaleGuard callers | source-verified | full |
| Failed paths do not mint cash | lender.ts:661-705,1037-1060 | source-verified | full |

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

none recorded for this stage

## Stage verdict

No wrongful lien release or cash minting path found in current source.

Evidence class legend: **source-verified** = read directly from current `src/`;
**source-derived** = arithmetic/control-flow derived from source but not executed;
**committed-artifact** = dated artifact, not proof of today's behavior;
**runtime-probed** = not performed in this audit (no dispatcher probe authorized).
