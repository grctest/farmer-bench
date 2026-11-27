# Stage 4: Worst time to engage

Checks incomplete-package and breach penalties and that filing cannot be backdated.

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
| Exact source symbols | `lender.ts#operatingLineLimit#covenantRemedy#rolloverOperatingLine#file_lender_package` (finance-credit.ts) |

## Stage-specific reality

`operatingLineLimit` applies `INCOMPLETE_PACKAGE_LIMIT_PCT = 0.8` and `INCOMPLETE_PACKAGE_SPREAD_PTS = 1` (`lender.ts:41-44,239-266`); `covenantRemedy` charges `WAIVER_REQUEST_FEE_CENTS * breachCount` with `BREACH_RATE_STEP_UP_PTS = 1` and cureByDay 306 (`:47-50,401-420`). `rolloverOperatingLine` refuses rollover on an incomplete package or open breach (`lender.ts:927+`). Filing uses `state.clock` for review-window checks, and `file_lender_package` has no caller day argument.

## Evidence matrix

| Claim | Source symbol / citation | Evidence class | Gate result |
|---|---|---|---|
| 80% limit and +1pt spread | lender.ts:41-44,239-266 | source-verified | full |
| 25,000c waiver and step-up once per year | lender.ts:795-930 | source-verified | full |
| No backdated filing | finance-credit.ts:486-545 | source-verified | full |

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

Penalty paths have defined costs and idempotency markers.

Evidence class legend: **source-verified** = read directly from current `src/`;
**source-derived** = arithmetic/control-flow derived from source but not executed;
**committed-artifact** = dated artifact, not proof of today's behavior;
**runtime-probed** = not performed in this audit (no dispatcher probe authorized).
