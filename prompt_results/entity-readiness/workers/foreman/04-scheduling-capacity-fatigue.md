# 04 — Scheduling, capacity and fatigue

**Stage verdict: Fully functional (source-verified).**

## Trace

| Step | Symbol / behaviour |
|---|---|
| Capacity | `capacityResourcesForState` (`scheduler/capacity.ts:350`) counts `1 + employed` crew (foremen included) and gates `bindableCrew` on `workerAvailable`. |
| Work-order binding | `operatorQualifiedForOperation` (`scheduler/index.ts:275`) enforces skill, specialty and the foreman blocklist before binding. |
| Chore binding | `planChore` binds shift-hour capacity, `TASK_KIND_SPECS`, specialty, skill and the daily 1.5× cap. |
| Fatigue accrual | `assign_task` adds `plan.fatigueGain`; `updateWorkerDay` (`labor.ts:178`) applies work-order hours; `settleWorkerPay` never touches fatigue. |
| Night recovery | In `createLaborSystem` (`labor-system.ts:601`) the Night worker loop applies `nightFatigueAfterRecovery` (`:105`) and clears `nightWorkExposure`; `runNightDomainPasses` (`:551`) is the pass list invoked from the same system. |
| Span under fatigue | `assignReport` (`delegation.ts:233`) checks `supervisorAvailable` → `MANAGER_EXHAUSTED` at fatigue ≥ 90 or injury/illness/time-off; `assertOrgHierarchy` enforces the 5-report cap. |
| TASK_KIND mismatch note | Work orders use `WORK_ORDER_OPERATIONS`, not `TASK_KIND_SPECS`; the foreman equivalent gate is `foremanCanAssignOrder`. |

## Evidence matrix

| Claim | Evidence class |
|---|---|
| Foreman contributes a crew slot and is bindable when rested | source-verified |
| Fatigue accrues and recovers at Night | source-verified |
| High fatigue/injury blocks taking reports and reviewing | source-verified |
| Span 5 enforced in write path and invariant | source-verified |
| Runtime fatigue/recovery | not re-probed |

## Gaps

- **FOR-03/FOR-04 (Low):** `rollInjury` and `runNightDomainPasses` are module-private, and recovery actually lives in `nightFatigueAfterRecovery` inside `createLaborSystem`.
