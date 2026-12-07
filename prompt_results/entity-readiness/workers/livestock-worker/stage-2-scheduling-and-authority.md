# Stages 4-6: scheduling, task authority, payroll and morale

Covers section-3 stages 4 (scheduling/capacity/standing duties/night work), 5 (task assignment and
review/delegation authority) and 6 (payroll, morale, retention).

## Evidence matrix

| Stage | Public tool / action | Registration / availability | Handler | Engine mutation | Scheduler / Night | Persisted state | Observation / alert | Ledger / NAV | Source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|
| 4 | `manage_workforce action=roster` | workforce entry 98.1 | `setStandingDuty` | duty record with interval and rotation | `advanceStandingDuties` in Night passes | `extendedSystems.standingDuties` | `gaps`, overdue alerts | duty hours feed wages | `workforce.ts:302-372`, `:644-806` | source-verified |
| 4 | `assign_task kind=night_check|lambing_watch` | labor entry, after first hire | `planChore` | pay/fatigue/morale, `nightWorkExposure+1` | Night fatigue pass | `WorkerState.nightWorkExposure`, `nightWorkRecoveryDays` | observation `nightWorkExposure` | pay accrued | `tools/registry/labor.ts:1351-1378`, `labor-system.ts:96-109` | source-verified |
| 4 | `get_action_capacity` | scheduler entry | capacity readout | none | reserves parlor + duty hours | n/a | `milkingHoursReserved` | n/a | `scheduler/capacity.ts:396-418`, `:516` | source-verified |
| 5 | `assign_task` | labor entry | `planChore` | task ticket, attendance, pay | Night reliability fold | `taskAssignments` | task queue | pay accrued/withheld | `task-assignments.ts:765-909`, `:489-525` | source-verified |
| 5 | `delegate_work_order`, `verify_task` | delegation entries (after first hire) | `delegateWorkOrder`, `verifyTask` | binds/queues operator, review state | `advanceDelegationNight` | `workOrders`, `taskAssignments`, seam review | `get_task_queue`, org chart | wage escrow/release | `delegation.ts:226-...`, `:506-521`, `:668` | source-verified |
| 6 | `pay_payroll` | labor-payroll entry | payroll handler | pays bill, clears accruals | Night ages bill | `labour.wagesPayableCents`, `payrollDueDay`, `payrollOverdueDays` | `PAYROLL_NOW` notice | `labor`/`insurance` debit, cash credit | `tools/registry/labor-payroll.ts:19-221` | source-verified |

## Trace notes

- **Standing duties are budgeted and executed.** `setStandingDuty` validates task, interval
  (1-30), worker existence and the care-task blocker (`workforce.ts:302-339`). Duty hours are part
  of the daily overhead reserve (`scheduler/capacity.ts:516` via `dutyHoursReservedForState`).
  `advanceStandingDuties` rotates assignees by that duty's completion count and rolls attendance
  (`workforce.ts:644-806`).
- **Duty status present/late/no_show is real and consequential.** `DutyCompletionRecord.status`
  (`workforce.ts:138-145`) is written from `rollTaskAttendance` (`task-assignments.ts:531-568`).
  `late` and `no_show` cut pay (half/full day), morale and reliability (`workforce.ts:719-787`);
  the Night fold `rollWorkerReliabilityNight` updates the EWMA and `noShowProb`
  (`task-assignments.ts:489-525`).
- **Night work is an exposure attribute with a real fatigue effect.** `night_check` (2 h) and
  `lambing_watch` (4 h) carry `nightPremiumMultiplier: 1.25` (`task-assignments.ts:62-77`). A night
  chore increments `nightWorkExposure` and sets `nightWorkRecoveryDays = 1`
  (`tools/registry/labor.ts:1373-1378`). The Night pass charges `5 * exposure` fatigue and sheds
  `NIGHT_FATIGUE_RECOVERY_POINTS = 12` (`labor-system.ts:96-109`, `:897-916`). See LW-01.
- **Payroll settles once and posts the comp premium.** `settleWorkerPay` zeroes accrual, stamps
  `lastSettledPayCents` and withholds failed-critical pay (`labor.ts:351-393`). `pay_payroll`
  posts wages to `labor` and the premium to `insurance` in separate balanced entries, then draws
  down the per-worker accrual so the same wages cannot become payable twice
  (`labor-payroll.ts:110-167`). Morale/quit uses `moraleBand`/`resignationRisk`
  (`crew-morale.ts:6-13`, `labor-system.ts:859-888`).
- **Review/delegation.** `FOREMAN_TASK_ALLOWLIST` includes `feeding_assist` but not vaccinate/vet
  (`delegation.ts:506-521`); critical failed work requires owner review unless a high-scoring
  foreman overrides via `FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE` (`delegation.ts:40`, `:285-298`).

## Stage verdicts

- Stage 4: **Partially functional** (night-work exposure recovery defect LW-01; blocked-duty
  bookkeeping LW-02).
- Stage 5: **Fully functional** (source-verified binding, attendance, review and rollback paths).
- Stage 6: **Fully functional** (source-verified payroll, premium, morale and quit paths; economic
  effect not re-probed).
