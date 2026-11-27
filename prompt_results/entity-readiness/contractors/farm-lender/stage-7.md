# Stage 7: Service quality and gates

Checks all seven covenants and six documents are evaluated at the day-306 check.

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
| Exact source symbols | `lender.ts#LENDER_COVENANTS#COVENANT_THRESHOLDS#covenantResults#covenantInputsFromState#checkLenderCovenants`; `finance/lending-night.ts#covenantsNight` |

## Stage-specific reality

`LENDER_COVENANTS` lists seven names (`lender.ts:66-77`); `covenantResults` evaluates each against `COVENANT_THRESHOLDS` 500,000c working capital, 0.6 D/NAV, 1.2 current ratio, 200,000c capex plus boolean new-debt/insurance/collateral-sale tests (`:80-86,330-400`); `covenantInputsFromState` derives inputs from state (`:752+`). `checkLenderCovenants` runs from day 306 onwards via `covenantsNight` (`lending-night.ts:163`). `LENDER_PACKAGE_DOCUMENTS` has six entries (`lender.ts:53-60`).

## Evidence matrix

| Claim | Source symbol / citation | Evidence class | Gate result |
|---|---|---|---|
| Seven covenants evaluated with five thresholds | lender.ts:66-86,330-400 | source-verified | full |
| Night caller at/after day 306 | lending-night.ts:163 | source-verified | full |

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

Covenant evaluation is live; the projection document dependency is noted in M-2.

Evidence class legend: **source-verified** = read directly from current `src/`;
**source-derived** = arithmetic/control-flow derived from source but not executed;
**committed-artifact** = dated artifact, not proof of today's behavior;
**runtime-probed** = not performed in this audit (no dispatcher probe authorized).
