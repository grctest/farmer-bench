# Stage 3 — Scheduling cuts

**Verdict: partially functional.** Cut work orders bind qualified workers and settle real labour, but duty types cannot express a cutting or delivery duty.

## Evidence matrix

| Gate | Result | Evidence | Class |
|---|---|---|---|
| Exposed | pass | `set_worker_schedule`, `set_standing_duty`, `delegate_work_order`, `bind_runnable_crop_work_order` | source-verified |
| Reachable | pass | an order exists; a qualified worker is available | source-verified |
| Executed | pass | `bindRunnableCropWorkOrder` (`registry-work-order-zones.ts`), `runScheduler` (`scheduler/index.ts`), `createLaborSystem` (`labor-system.ts`) | source-verified |
| Effective | pass | worker skill factor, reserve hours (`reserveHoursForState`, `workforce.ts:910`) and queueing affect who cuts; flower cut labour posts per field/zone key | source-verified |
| Observable | pass | work-order and capacity readouts | source-verified |
| Settled/durable | pass | `postFlowerCutLabour` books `labor`/`cash` once per key (`labor.ts:245`) | source-verified |

## Trace

- Engine: `workerSkillFactor` (`workforce.ts`), `setStandingDuty` (343), `reserveHoursForState` (910), `createLaborSystem` (`labor-system.ts`), `runScheduler` (`scheduler/index.ts`), `bindRunnableCropWorkOrder`, `applyCropWorkOrderCompletion` (`crop-completion.ts`).
- Persisted state: work-order bindings, worker hours/fatigue, standing duties, cut labour postings.
- Ledger/NAV: wage liability and cash.

## Notes

`setStandingDuty` validates `isCareTask(task)`; cutting and delivery are not care tasks, so the only ways to schedule them are work orders and delegation. Qualification is enforced at binding, not from a caller label.
