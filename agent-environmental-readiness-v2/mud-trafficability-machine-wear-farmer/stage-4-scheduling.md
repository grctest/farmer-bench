# Stage 4 — Scheduling

**Question:** does `runScheduler` refuse or reschedule blocked work rather than only warn?

## What works

- `trafficOverrideFor` (`src/farmbench/engine/scheduler/index.ts:336-339`) reads `order.trafficOverride` or `order.effectData.trafficOverride`; unfit work is skipped at four dispatch/resume points (`:525,678,991,1048`) unless the override is set. This is a real refusal, not a notice.
- Work orders persist the override: `createWorkOrder` copies it into `WorkOrderState` (`src/farmbench/engine/scheduler/work-orders.ts:448-450`), and planting/harvest order creation accepts the `trafficOverride` argument (`registry-work-order-planting.ts:195,734,997`; `registry-work-order-harvest.ts:37,210,302`). A forced order is therefore schedulable end to end.
- The schema surface expresses the argument: `trafficOverride` is in the shared `COMMON_TOOL_ARG_KEYS` merged into every fallback schema (`src/farmbench/tools/input-schema-fallbacks.ts:149,346-476`) and is typed as a boolean (`:502`).
- `autoResumeDecision` is now called by the live scheduler and scheduler tools (`scheduler/index.ts:1003,1084`; `tools/registry/scheduler.ts:299,979,1119`), so paused/overdue orders have a re-validation state machine instead of vanishing.

## What is broken / missing for an agent

- On the unfit-dispatch branch the scheduler holds/skips the order without a fit-specific resume reason aimed at trafficability. `resumeWhen`/`TRAFFICABILITY` is not set there, so an agent reading `get_work_order_resume` gets no guarantee that the order will restart when the field thaws/dries; overdue orders can still auto-cancel (`scheduler/index.ts:1051-1087`).
- There is no scheduled "wait until fit" action — see stage 3. The agent must poll manually and recreate work.

## How to fix

On each `!field.trafficable && !trafficOverrideFor(order)` branch in `runScheduler`, attach `setResumeConditions(order, { reason: 'trafficability', fieldId })` plus an alert naming the enabling tool, and extend `autoResumeDecision` to re-check `isTrafficable(field.soil)` on the night pass so fit-gated orders resume automatically when conditions clear.

**Docs:** `lat.md/scheduler.md#Work orders`, `#Carry-over and resume`, `#Scheduling loop`; `lat.md/tool-domains.md#Schema fallbacks`.
