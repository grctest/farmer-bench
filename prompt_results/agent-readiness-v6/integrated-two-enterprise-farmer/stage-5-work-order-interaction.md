# Stage 5 - Work-order interaction

Verdict: **Fully functional**.

Goal: competing plant/harvest/forage/livestock chores activate, prioritize, preempt, carry over, pause/resume and auto-cancel without losing an enterprise's work.

## Trace

| Element | Evidence | Class |
|---|---|---|
| Dispatch | `runScheduler`/`createSchedulerSystem` (`src/farmbench/engine/scheduler/index.ts`) with deterministic `sortWorkOrders` priority | source-verified |
| Preemption | `preemptForHigherPriority` (`scheduler/work-orders.ts`) | source-verified |
| Activation | `activateWorkOrder` with `ActivationCapabilityVerdict` (`scheduler/work-orders.ts`, `machine-capability.ts`) | source-verified |
| Carry-over | `autoResumeDecision`; `MACHINE_HOLD_DAYS` 5, `AUTO_CANCEL_PAUSED_DAYS` 21, overdue bump cap 7 | source-verified |
| Pause/resume | `pause_work_order`, `resume_work_order` (operator rebind + qualification gate) | source-verified |
| Chore reservation | one-off chore hours reserved from capacity before dispatch | source-verified |
| Idempotency | content-addressed dispatcher keys survive phase changes | source-verified |

## Gate results

All applicable gates pass: a paused order keeps its place with explicit resume conditions, and auto-cancel books the sunk cost.

No findings at this stage.
