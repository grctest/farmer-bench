# Stage 4 — Scheduling, capacity and fatigue

## Scope

A standing duty places the worker on the right days; `workerAvailable` respects duties, work hours and fatigue; `runNightDomainPasses` advances rest/availability; a spray order cannot bind a worker already committed; fatigue/overtime changes injury risk; over-capacity queues with an enabling path.

## Stage verdict

**Partially functional** — availability/rest/fatigue/shift-cap and Night advancement are live; the spray standing duty is a dead-end blocker (SPRAY-04).

## Evidence matrix

| Layer | Detail | Source symbol | Evidence class |
|---|---|---|---|
| Availability gate | `workerAvailable` (employed, no injury/illness, no time off, fatigue < 90, hours <= 1.5× shift); `workerWithinDailyShiftCap`. | `engine/labor.ts#workerAvailable`, `workerWithinDailyShiftCap` | source-verified |
| Fatigue | `fatigueGainForHours = 5*(hours-8)` capped 100; `NIGHT_FATIGUE_RECOVERY_POINTS = 12`; `updateWorkerDay` accrues pay/fatigue. | `engine/labor.ts#fatigueGainForHours`, `NIGHT_FATIGUE_RECOVERY_POINTS` | source-verified |
| Night pass | `createLaborSystem` calls `runNightDomainPasses` (not exported) which runs `advanceDelegationNight` (→ `advanceStandingDuties`/`advanceSprayStandingDuties`), `advanceWorkerPerformanceNight`, `advanceLabourComplianceNight`, work-window, etc. | `engine/labor-system.ts#createLaborSystem`; `engine/delegation.ts#advanceDelegationNight`; `engine/workforce.ts#advanceStandingDuties` | source-verified |
| Capacity | `capacityResourcesForState` derives crew `1 + employed`, serviceable machines/trucks; overhead reserve includes standing duty hours (`dutyHoursForWorkerOnDay`) and chores; `get_action_capacity` publishes the same budget. | `engine/scheduler/capacity.ts`; `tools/registry/scheduler.ts#get_action_capacity` | source-verified |
| Spray duty | `setSprayStandingDuty` validates specialty/skill/availability; `advanceSprayStandingDuties` rolls attendance and docks reliability/morale on no-show/late; `workerCommittedToSprayDuty` blocks binding a spray order for the window. No completion path, no hours, no `gaps` row. | `engine/workforce.ts#setSprayStandingDuty`, `advanceSprayStandingDuties`, `workerCommittedToSprayDuty`; `engine/scheduler/index.ts#operatorQualifiedForOperation` | source-verified |
| Queue / activation | No runnable machine/operator → order stays `QUEUED` with `enablingTool` (e.g. `activate_work_order`, `order_input`, `hire_worker`); `manage_workforce`/`rest_worker`/`advance_one_day` guide recovery. | `tools/registry-work-orders.ts`; `tools/work-order-planning.ts#withActivationView` | source-verified |
| Injury/attendance | Night `rollInjury` uses `heatInjuryFactor` and `safetyIncidentRate`; `noShowProbFor`/`reliabilityScoreFor` drive duty attendance and task roll. | `engine/labor-system.ts`; `engine/task-assignments.ts#noShowProbFor`, `reliabilityScoreFor` | source-verified |

## Trace summary

Fatigue and shift-cap gates are real and enforced at both booking and every scheduler tick (`operatorQualifiedForOperation` re-checks `workerAvailable` and `workerWithinDailyShiftCap`). Night recovery (`NIGHT_FATIGUE_RECOVERY_POINTS`) and work-window gates advance in `runNightDomainPasses`. The defect is the spray duty: it consumes a hand's spray eligibility for the duty window without producing a spray pass, hours, pay or completion record, and `run_round` cannot resolve a spray duty.

## Findings referenced

- SPRAY-04; SPRAY-10 (non-exported Night pass).
