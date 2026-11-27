# Stage 13: Invariants, guard paths and 365-day durability

Checks filing, pledging, breach, lien release and tick preserve valid state.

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
| Exact source symbols | `invariants.ts#assertStateInvariants`; `tick.ts#runTick`; `lender.ts#checkLenderCovenants#lienSaleGuard` |

## Stage-specific reality

`assertStateInvariants` delegates to `assertLeverageState`, `assertComplianceState`, `assertFinance` and related checks (`invariants.ts:112,147-148`); `runTick` validates after each tick (`tick.ts:80-105`). Covenant markers are keyed by year so repeated Night passes are idempotent (`lender.ts:795-930`). Incomplete package, breach, wrong-phase and sale-with-lien paths reject before mutation. No 365-day run was executed.

## Evidence matrix

| Claim | Source symbol / citation | Evidence class | Gate result |
|---|---|---|---|
| Invariant coverage on every tick | invariants.ts:112,147-148; tick.ts:80-105 | source-verified | full |
| Year-keyed idempotence markers | lender.ts:795-930 | source-verified | full |
| Fixed-seed 365-day run | not executed | runtime-probed | not performed |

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

Structural durability is source-verified; terminal-state reachability is not runtime-proven.

Evidence class legend: **source-verified** = read directly from current `src/`;
**source-derived** = arithmetic/control-flow derived from source but not executed;
**committed-artifact** = dated artifact, not proof of today's behavior;
**runtime-probed** = not performed in this audit (no dispatcher probe authorized).
