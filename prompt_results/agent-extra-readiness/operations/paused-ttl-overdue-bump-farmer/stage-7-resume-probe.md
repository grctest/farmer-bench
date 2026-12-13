# Stage 7 - Resume probe

Scenario traced in source: an order is paused by a machine breakdown, the agent repairs the machine, then resumes before the 21-day TTL.

## Trace

1. Breakdown pause: `machinery-system.ts:541-601` -> `pauseWorkOrder` with kind `operator` (reason `machine breakdown`) and a pause stamp.
2. Night pass: operator released (`nightlyOperatorRelease`, `index.ts:2300`), machine held for `MACHINE_HOLD_DAYS = 5` then released with `stale: true` (`releaseStaleMachine`, `index.ts:2301-2305`; `carry-over.ts:398-427`).
3. Repair: `repair_machine` persists the paused order ids it is repairing (`registry/machinery-repair.ts:300-315`, `:382-384`). When the scheduled downtime elapses, `completeReadyRepairs` (`engine/machinery-system.ts:1066-1140`) resumes exactly those orders with `resumeWorkOrder` (`:1119`) after its operator/trafficability checks - this is the documented auto-resume, and it bypasses `autoResumeDecision` (F5).
4. Agent resume: `resume_work_order` (`registry/scheduler.ts:1297-1440`) -> `autoResumeDecision` with `allowOperatorResume: true` -> `resume` if gates, window and operator are fine -> `resumeWorkOrder` rebinds the operator, then activation re-checks the machine verdict.

## What works

Inside the TTL, a repaired machine plus a qualified hand resumes the order; a stale (machine-released) order can be re-bound via `reassignStaleMachine` (`carry-over.ts:437-456`) or the activation path.

## What is missing

- `resume_work_order` drops the `enablingTool`/`resumeAfterTick` fields of a hold decision, so the agent sees only the code and reason (see [stage 6](stage-6-resume-decision.md)).
- If the order is exactly at the cap, the Night pass cancels before the agent can resume - correct per the TTL, but the observation's `autoCancelDays` row is the only warning (F3).

## Not re-probed

Runtime confirmation of steps 1-4 was not executed in this batch.
