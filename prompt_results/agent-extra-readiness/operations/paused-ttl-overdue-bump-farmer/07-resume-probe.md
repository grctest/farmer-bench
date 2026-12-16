# Stage 7 — Resume probe

Question: repair the machine and reactivate; does a still-in-TTL order resume as documented?

## What works

- **source-verified** after `MACHINE_HOLD_DAYS` (5) the Night pass clears the paused order's
  machine (`releaseStaleMachine`, carry-over.ts:405-420, called at `scheduler/index.ts:2378`) and
  sets `stale: true`; the order stays paused, which the docs state is deliberate.
- **source-verified** the resume tool path supplies a `machineId` and rebinds:
  `registry/scheduler.ts:1425-1465` builds `{ ...order, machineId: boundMachine }` and calls
  `resumeWorkOrder`, which requires a machine and a paused status.
- **source-verified** `resumeWorkOrder` clears pause stamps and `resumeAfterTick`
  (work-orders.ts:837-860; `clearResumeAfterTick` in the caller), and `paused_operator` orders are
  never auto-resumed (`autoResumeDecision` hold).
- **source-verified** a repair sets the machine back in service, so `resumableMachineFor`
  accepts it.

## Gaps

- The resume tool refuses an invalid status with `TypeError` (work-orders.ts:847), i.e. a harness fault, not a clean domain refusal.

## Fix

- Use `assertTransition(order, 'active')` in `resumeWorkOrder` so the refusal is a domain error.
