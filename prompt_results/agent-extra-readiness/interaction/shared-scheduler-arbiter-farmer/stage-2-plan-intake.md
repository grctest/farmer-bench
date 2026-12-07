# Stage 2: Plan intake

Does a whole-farm plan convert enterprise intentions into real queued orders
with a priority and an enterprise identity?

**Verdict: Functional.**

| Field | Evidence |
| --- | --- |
| Tool/schema | Work-order creation tools (`plant_field`, `spray_field`, `harvest_field`, ...), whole-farm plan tools |
| Registration/availability | Phase `M/A/E`; no scheduler prerequisite |
| Handler | `createWorkOrder` (`engine/scheduler/work-orders.ts:570-656`) |
| Engine mutation | Appends a `WorkOrderState` with `status: 'proposed'` |
| Scheduler/Night caller | `runScheduler` resumes/queues and dispatches proposed/queued orders |
| Persisted state/invariants | Work orders are part of `FarmState`; ids allocated from a persisted high-water sequence |
| Observation/alert | Visible in the work-order view |
| Ledger/NAV | Planting orders post seed expense once when first bound (`scheduler/index.ts#runScheduler`) |
| Source symbol | `src/farmbench/engine/scheduler/work-orders.ts#createWorkOrder` |
| Evidence class | source-verified |

## What works

- Every order carries `priority` (default 0), `createdTick`, `dueDay`,
  `fieldId`, and `enterpriseId: input.enterpriseId ?? input.fieldId`
  (`work-orders.ts:608,630-635`).
- Agent priority is settable through the scheduler tool schema
  (`tools/registry/scheduler.ts:546`).
- Overdue orders get a bounded Night priority bump
  (`scheduler/index.ts:2198-2241`).

## What is broken or missing

- The "enterprise identity" is usually just the field id (F02-2).

## Fix

See F02-2.
