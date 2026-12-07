# Stages 4-6: scheduling, task authority, payroll

Covers section-3 stages 4-6 for the `stockperson` specialty.

## Evidence matrix

| Stage | Public tool / action | Registration / availability | Handler | Engine mutation | Scheduler / Night | Persisted state | Observation / alert | Ledger / NAV | Source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|
| 4 | `manage_workforce action=roster` (`task=vaccinate|deworm|...`) | workforce entry | `setStandingDuty` | `StandingDutyRecord` | `advanceStandingDuties` Night | `extendedSystems.standingDuties` | `gaps`, overdue alerts | duty hours -> wages | `workforce.ts:302-372`, `:644-806` | source-verified |
| 4 | `assign_task kind=night_check|lambing_watch` | labor entry | `planChore` | pay, fatigue, night exposure | Night fatigue pass | `nightWorkExposure` | observation | pay accrued | `tools/registry/labor.ts:1351-1378` | source-verified |
| 4 | capacity reserve | scheduler | `capacityResourcesForState` | reserve | `dutyHoursReservedForState` | n/a | `get_action_capacity` | n/a | `scheduler/capacity.ts:516` | source-verified |
| 5 | `manage_herd_work`, `manage_livestock` health paths | livestock entries | herd-work / health handlers | sessions, diagnostics | n/a | herd work + health programme | `OPERATOR_NOT_QUALIFIED` | costs | `herd-work.ts:78-126`, `registry/herd-health.ts:51-133` | source-verified |
| 5 | `delegate_work_order`, `verify_task` | delegation entries | delegation handlers | binds/reviews | `advanceDelegationNight` | `taskAssignments`, seams | task queue | wage hold/release | `delegation.ts:226-...`, `:668` | source-verified |
| 6 | `pay_payroll`, `set_workers_comp` | labor-payroll entries | payroll handler | clears accrual, premium | Night ages bill | `wagesPayableCents` | `PAYROLL_NOW` | `labor`/`insurance`/cash | `labor-payroll.ts:19-221` | source-verified |

## Trace notes

- **Standing duties and night work.** Vaccinate/deworm and similar duties are rostered with the
  care-task specialty gate; duty hours are reserved and paid. `night_check`/`lambing_watch` carry
  `nightPremiumMultiplier: 1.25` and increment night exposure (`task-assignments.ts:62-77`,
  `labor.ts:1373-1378`). Missed muster duties surface as no-show/late completions and overdue
  alerts (`workforce.ts:719-787`, `:809-832`).
- **Authority.** `manage_herd_work` refuses mutating actions for a non-stockperson
  (`herd-work.ts:110-126`); `run_herd_diagnostic` refuses a named worker without the specialty
  (`herd-health.ts:74-90`). Binding and review run through the shared delegation layer
  (`delegation.ts:226-...`, `:668`).
- **Payroll.** Wages settle once at Night and `pay_payroll` posts the bill plus comp premium
  (`labor-payroll.ts:110-167`); morale/quit and injury are the same generic worker paths
  (`labor-system.ts:212-276`, `:859-888`).

## Stage verdicts

- Stage 4: **Partially functional** (rosters and night work real; LW-01 recovery defect is shared
  machinery, and blocked-duty bookkeeping affects stock duties too).
- Stage 5: **Fully functional** (source-verified binding and review on the gated paths).
- Stage 6: **Fully functional** (source-verified payroll and premium; no stockperson band).
