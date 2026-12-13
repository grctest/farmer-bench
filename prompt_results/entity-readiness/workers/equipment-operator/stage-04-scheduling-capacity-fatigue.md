# Stage 4 — Scheduling, capacity and fatigue

Operator slots are counted in capacity, fatigue accrues with the documented formula and recovers 12 per Night, exhaustion at 90 removes availability, and overtime pays 1.5x once at Night settlement. Queued work can be re-delegated.

## Evidence matrix

| Item | Exact source symbol | Evidence |
|---|---|---|
| Capacity | `capacityResourcesForState` crew `1 + employed`, onboarding factor (`scheduler/capacity.ts:354-420`) | source-verified |
| Fatigue gain | `fatigueGainForHours = min(100, 5 × max(0, hours − 8))` (`labor.ts:163-168`) | source-verified |
| Night recovery | `NIGHT_FATIGUE_RECOVERY_POINTS = 12` (`labor.ts:336-339`) | source-verified |
| Exhaustion | `workerAvailable` fatigue < 90 (`labor.ts:465-476`); binding refuses | source-verified |
| Hour cap | `shiftHours × 1.5` (`labor.ts:536-555`, `scheduler/index.ts:324-327`) | source-verified |
| Overtime pay | `updateWorkerDay` overtime × 1.5 (`labor.ts:171-191`); whole-day premium `dailyLaborCycle` (`labor-system.ts:172-205`); settled once `settleWorkerPay` (`labor.ts:364-406`) | source-verified |
| Reassignment | `delegate_work_order` on queued/proposed orders (`delegation.ts:705-743`); `rest_worker` books leave (`tools/registry/labor.ts:830-875`) | source-verified |

## Trace

- Public action: `activate_work_order`, `rest_worker`, `delegate_work_order`, `end_day`.
- Handler/engine: scheduler binding, labour Night pass.
- Engine mutation: `fatigue`, `payAccruedCents`, `timeOffDays`, `workerSeams.hoursWorkedToday`.
- Scheduler/Night: `runNightDomainPasses`, daily cycle.
- Persisted state/invariants: `WorkerState`, `LabourState`, `workerSeams`.
- Observation/alert: fatigue, hours, payroll counters.
- Ledger/NAV: wages payable.
- Evidence: source-verified.

## Findings

None. Overtime is premium-only at Night, so straight-time accrued during the day is not double-paid.

## Verdict

**Fully functional.**
