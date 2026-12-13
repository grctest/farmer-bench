# Stage 4 - Scheduling, capacity and fatigue

Stage verdict: **Fully functional** technically (one shared Low).

Standing duties reserve capacity, the daily band bounds a multi-stop day, one operator cannot hold two machines in one pass, fatigue and heat feed the injury roll, and an over-capacity request is queued with an actionable path.

## Trace

| Concern | Evidence (source-verified) |
|---|---|
| Duty roster | [[src/farmbench/engine/workforce.ts#setStandingDuty]] (312-390); reserved hours [[src/farmbench/engine/workforce.ts#dutyHoursReservedForState]] (905-914) inside [[src/farmbench/engine/scheduler/capacity.ts#resolveOverheadReserveHours]] (746-765). |
| Daily band | `workerWithinDailyShiftCap` (labor.ts:498-533); the scheduler records each progressed order's hours on the absolute-day seam (scheduler/index.ts:1533-1545). |
| One operator, one machine | `usedOperatorIds`/`usedMachineIds` per dispatch pass (scheduler/index.ts:1250-1360). |
| Fatigue / heat | [[src/farmbench/engine/labor.ts#updateWorkerDay]] (158-190); `heatInjuryFactor` in `rollInjury` (labor-system.ts:858-866). |
| No-show | [[src/farmbench/engine/task-assignments.ts#noShowProbFor]] (433-446). |
| Night rest | [[src/farmbench/engine/labor-system.ts#createLaborSystem]] (1145-1186). |
| Over-capacity | Order stays queued with `CAPACITY_SHORTFALL` + `hire_contractor` (scheduler/index.ts:1354-1378). |

## Findings

- **MO-05 (Low)** - Night standing-duty hours settle outside the single daily band (labor-system.ts:774-793).
