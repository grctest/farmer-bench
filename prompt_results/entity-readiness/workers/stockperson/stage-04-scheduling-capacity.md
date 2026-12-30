# Stage 4 — Scheduling, capacity and duties

**Verdict: Partially functional (source-only).**

`setStandingDuty` books a care-duty roster with a rotation; `capacityResourcesForState` and `dutyHoursReservedForState` publish the capacity claim; `night_check`/`lambing_watch` carry `nightPremiumMultiplier` and increment the assistant's `nightWorkExposure` at assignment; the Night labour pass charges fatigue and applies recovery. The gaps are that the Night duty rotation does not enforce the 1.5× shift cap (STK-08), that Night duty completion bypasses the care-task cost/settlement (STK-01), and that a failed prerequisite still marks the duty done (STK-04).

## Evidence matrix

| Step | Tool / symbol | What it does | Evidence |
|---|---|---|---|
| Book a care duty | `manage_workforce action=roster` → `setStandingDuty` (`workforce.ts:412`) | validates care task, interval 1..30 days, worker existence, `careTaskBlocker` (skill/specialty/availability), herd existence; writes `standingDuties.duties`; max 16 duties | source-verified |
| Duty capacity claim | `dutyHoursReservedForState` (`workforce.ts:1084`) | `sum(CARE_TASK_SPECS[task].hours * assignees / interval)`; published through `get_action_capacity` and scheduler reserve via `resolveOverheadReserveHours` | source-verified |
| Chore capacity | `capacityResourcesForState` (`scheduler/capacity.ts:350`) | available crew hours minus overhead reserve; chore hours reserved via `choreHoursReserved` seam | source-verified |
| Night chore roster | `assign_task kind=night_check|lambing_watch` | `TASK_KIND_SPECS` (`task-assignments.ts:54`) gives `nightPremiumMultiplier: 1.25`, `critical: true`, `escalationBelowSkill: 0.8`; specialty gate `stockperson` | source-verified |
| Night exposure accrual | `assign_task` handler (`tools/registry/labor.ts:1425-1445`) | increments `nightExposureCount` and sets `nightWorkExposure += 1`, `nightWorkRecoveryDays = 1` on that worker | source-verified |
| Night exposure consequence | `createLaborSystem` (`labor-system.ts:955-990`) | `nightFatigueAfterRecovery(fatigue, exposure)` = `+5 per outstanding exposure - 12 recovery`, floored at 0; one recovery night clears exposure | source-verified |
| Standing duty Night pass | `advanceDelegationNight` → `advanceStandingDuties` (`delegation.ts:606`, `workforce.ts:820`) | for each due duty: blocker check, attendance roll, `guardedDutyCareTask`, reliability/morale/pay updates, completion record, `lastDone` advance | source-verified |
| Night duty cost | `advanceStandingDuties` | **does not** charge `CARE_TASK_SPECS[task].costCents` or check cash — only manual `runDutyRound` does | source-verified — **STK-01** |
| Night duty shift cap | `advanceStandingDuties` → `dutyHoursForWorkerOnDay` → `updateWorkerDay` | duty hours accrue at Night without the 1.5× cap check used at assignment | source-verified — **STK-08** |
| Missed check visibility | `advanceStandingDuties` | attendance `no_show`/`late` produces `DUTY_NO_SHOW`/`DUTY_LATE` notices, morale/reliability penalty and unpaid wages; prerequisite failure produces `DUTY_UNAVAILABLE` but then marks completion (STK-04) | source-verified |
| Night duty round action | `manage_workforce action=run_round` → `runDutyRound` (`workforce.ts:645`) | manual completion: blocker, cash check, `guardedDutyCareTask`, `pay(costCents)`, completion, `lastDone` | source-verified |

## Notes

- `night_work` is a work-exposure attribute, not an off-duty simulation: no home, housing, family or off-farm hour model exists.
- `setStandingDuty` sets `phase: 'morning'`; duties are materialised at Night, not per day-phase.
- `dutyHoursForWorkerOnDay` counts only `present`/`late` completions; a `no_show` does not accrue hours.
- `standingDutyAlerts` surfaces overdue duties with `enablingTool: 'manage_workforce'`.

## Gaps recorded

- STK-01 (Critical): Night duty rounds bypass care-task cost and cash gate.
- STK-04 (High): prerequisite-failed Night duty is still recorded complete.
- STK-08 (Medium): Night duty hours are not bounded by the daily 1.5× shift cap.