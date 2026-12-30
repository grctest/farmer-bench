# Stage 3 — Availability, no-shows and reliability

**Status: Partially functional** (source-verified only).

`workerAvailable`, `noShowProbFor` and `reliabilityScoreFor` are live and are
read by the scheduler/duty layer and by the observation. They are **not** read
by the flower-cut posting: `postFlowerCutLabour` checks only `employed`,
PPE, hours > 0 and the daily shift cap.

## Evidence matrix

| Requirement | Symbol | Handler / caller | Observation | Evidence |
|---|---|---|---|---|
| Availability check exists | `src/farmbench/engine/labor.ts#workerAvailable` | `operatorQualifiedForOperation`, `bees.ts`, `labor.ts` | `crewReadiness` injury/illness | source-verified |
| No-show probability | `src/farmbench/engine/task-assignments.ts#noShowProbFor` | `rollTaskAttendance` / `planChore` path | `crewReadiness[].noShowProb` | source-verified |
| Reliability score | `src/farmbench/engine/task-assignments.ts#reliabilityScoreFor` | `updateWorkerReliability` EWMA | `crewReadiness` (via seam) | source-verified |
| No-show blocks/suspension affects cut | `postFlowerCutLabour` | Not consulted; only `employed` + shift cap | n/a | source-verified |
| Availability disclosed before committing | `buildObservation` → `crewReadiness` | `noShowProb`, `injury`, `illness`, `hoursUsedToday`, `shiftHours` | yes | source-verified |

## Trace

- `operatorQualifiedForOperation` calls `workerAvailable(worker, order?.lastProgressHours ?? 0)`
  and `workerWithinDailyShiftCap`, so a worker who is ill/injured/on approved
  time off (or at fatigue ≥ 90) cannot be bound to a work order at dispatch.
- `rollTaskAttendance` is driven by `noShowProbFor` for task assignments
  (`assign_task`), not for work orders. A no-show on a flower *work order* is
  not rolled anywhere; the order simply waits for a qualified operator.
- `postFlowerCutLabour` (the actual per-cut gate) does not call
  `workerAvailable` or read reliability: an employed worker who is currently
  injured, ill, on time-off, or at fatigue ≥ 90 could still be passed as the
  `workerId` at completion if they were the order's operator.
  (In practice the scheduler would not keep an unavailable operator bound, but
  the posting path itself imposes no availability invariant — a direct
  completion call can bypass it.)

## Gap

FCC-02 (availability not checked at the per-cut posting). Also, because the
`flower_cutter` specialty has no operation, no reliability history from flower
cuts exists: the cutting crew never actually runs tasks that feed
`reliabilityScoreFor`.
