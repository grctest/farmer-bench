# Stage 3 - Availability, no-shows and reliability

Question: do `workerAvailable`, `noShowProbFor` and `reliabilityScoreFor` run on real state, so a no-show or unreliable cutter changes whether the cut happens, and is the agent told who is available before committing to a bloom window?

## Verdict

Partially functional. The work-order binding path respects availability, fatigue, injury and the daily shift cap. But the per-cut labour posting bypasses `workerAvailable`, and the hand-harvest crew path (the one that gates a flower harvest) does not roll attendance at all - it only checks a booked window's declared crew size.

## Evidence matrix

| Check | Authority / exact symbol | Evidence class | Result |
| --- | --- | --- | --- |
| Availability gate on binding | `scheduler/index.ts#operatorQualifiedForOperation` line 321 `workerAvailable(worker, order?.lastProgressHours ?? 0)`; pause on loss of qualification lines 935-950 | source-verified | Pass |
| No-show/reliability on chores | `src/farmbench/engine/task-assignments.ts#noShowProbFor`, `#reliabilityScoreFor`, `#rollTaskAttendance` | source-verified | Pass (chores) |
| Cut posting checks availability | `labor.ts#postFlowerCutLabour` (251-296) checks employed, PPE, hours and `withinOperatorDailyShiftCap` but not `workerAvailable` (injury/illness/time off/fatigue 90) | source-verified | **Fail - part of FCC-02** |
| Hand-harvest crew gate | `registry-work-order-harvest.ts#handHarvestCrewCovers` (160-180) requires a booked crew window with `crewSize >= requiredCrew`; no attendance/no-show roll | source-verified | Partial |
| Agent told who is available | `hire_worker` market, `get_worker_performance`, `get_labour_compliance_status`, observation `readiness` view (`tools.md` observations) | source-verified | Pass (general) |
| Blocked order queues with activation path | `registry-work-order-harvest.ts:584-603` returns `QUEUED` with `enablingTool: 'activate_work_order'` and `crewEnablingTool: 'manage_harvest'` | source-verified | Pass |
| Injured/ill worker cannot take assignment | `labor.ts#workerAvailable` (time off, fatigue < 90, shift band) | source-verified | Pass on binding |

## Trace

A flower harvest is proposed through `createOperationWorkOrder` and activated only if a machine/operator is qualified; `operatorQualifiedForOperation` calls `workerAvailable` and `workerWithinDailyShiftCap`, pausing an active order if the hand later becomes exhausted, injured or ill. The hand-picking gate additionally requires a booked custom crew window of the published size; if missing, the order returns `QUEUED` with actionable enabling tools instead of running for free.

The gap is the settlement path: `applyFlowerHarvestCompletion` calls `postFlowerCutLabour` with `order.operatorId`, and that function never calls `workerAvailable`, so an injured or time-off worker can still accrue cut hours and pay (if the shift cap allows). No-show and reliability rolls are wired to chore assignment, not to the cut posting or the crew window.

## Findings

- **FCC-02 (High)** - includes the missing `workerAvailable` check (fix improved to add it).

See [findings-and-fixes.md](./findings-and-fixes.md).
