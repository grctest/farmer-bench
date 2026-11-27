# Stage 5: Booking, lead time and capacity

Checks code-derived credit limits and collateral capacity with integer cents.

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
| Exact source symbols | `lender.ts#eligibleCollateralFromState#borrowingBaseCents#ADVANCE_RATE_PCT`; `finance-credit.ts#request_credit`; `credit.ts#creditProductCapCents` |

## Stage-specific reality

`eligibleCollateralFromState`/`borrowingBaseFromState` derive capacity from state (`lender.ts:141-199`); `borrowingBaseCents` and `ADVANCE_RATE_PCT = COLLATERAL_ADVANCE_PCT/100` (`:38`). `request_credit` derives amount and rating from state/catalog and uses a persisted `credit_request_seq` for unique scheduled IDs (`finance-credit.ts:320-390`). `pledge_collateral` markers are keyed by collateral ID; `creditProductCapCents` bounds products (`credit.ts:97`). Caller amounts are validated as safe integers.

## Evidence matrix

| Claim | Source symbol / citation | Evidence class | Gate result |
|---|---|---|---|
| Collateral derived from state | lender.ts:141-199 | source-verified | full |
| Integer markers and unique IDs | finance-credit.ts:320-390 | source-verified | full |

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

No caller-supplied limit or capacity path found.

Evidence class legend: **source-verified** = read directly from current `src/`;
**source-derived** = arithmetic/control-flow derived from source but not executed;
**committed-artifact** = dated artifact, not proof of today's behavior;
**runtime-probed** = not performed in this audit (no dispatcher probe authorized).
