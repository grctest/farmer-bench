# Gate 3 — Executed (refreshed)

**Gate:** dispatcher validation, normalization and idempotency route to the real handler; synchronous actions mutate state; work orders bind qualified resources or queue with an actionable activation path; scheduler/Night systems actually run.

## Evidence matrix

| Check | Evidence | Class |
|---|---|---|
| Haul binds through scheduler | `operatorQualifiedForOperation` (`scheduler/index.ts:275-389`), `activateOperationWorkOrder` (`registry-work-order-activation.ts`) | source-verified |
| Weight gate runs before an order | `haulLoadGate` in `haul_load` (`logistics.ts:1127-1133`) | source-verified |
| Night passes run | `runNightDomainPasses` (`labor-system.ts:520-559`) called at `:628`/`:1174`; `createLaborSystem`, `runScheduler` | source-verified |
| Order no-show/injury pause | `scheduler/index.ts:896-962` | source-verified |
| Weight math wrong for crops | LOG-01; clamp before axle LOG-05; enabling tool LOG-06 | source-verified |

## Trace

- Tool: haul work order; Handler: scheduler dispatch + `haulLoadGate`; Night: `createSchedulerSystem`/`createLaborSystem`; Symbols: `runScheduler`, `haulLoadGate`, `runNightDomainPasses`; Class: source-verified.

## Assessment

**Pass with caveat** (LOG-01, LOG-05, LOG-06). See [stage-04](stage-04-scheduling-capacity-queue-fuel.md) and [stage-05](stage-05-task-assignment-review-authority.md).
