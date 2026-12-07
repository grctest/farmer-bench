# Stage 4 — Scheduling (`runScheduler`)

The scheduler must refuse or reschedule blocked work, not merely warn.

## Evidence matrix

| Check | Result | Evidence |
|---|---|---|
| Active-order gate | Pauses on `!field.trafficable` unless override | `src/farmbench/engine/scheduler/index.ts:886-925` |
| Override helper | `trafficOverrideFor(order)` | `:596-601` |
| Dispatch work-window gate | `workWindowGateForOrder` with trafficable | `:607-619,1636,1740` |
| Cached input | Gates on `field.trafficable` | `:613,893`
| Source tick | Cached value refreshed by agronomy | `src/farmbench/engine/agronomy.ts:1412-1416` |
| Pause record | `pauseWorkOrder` with reason and enabling tool | `:902-923` |
| Order builder | `createWorkOrder` is a pure builder, no gate | `src/farmbench/engine/scheduler/work-orders.ts:569-670` |
| Order-creation gate | `createOperationWorkOrder` assesses the window | `src/farmbench/tools/registry-work-orders.ts:653-669` |
| Evidence class | source-verified | |

## Per-stage trace

- **Tool/schema:** `create_operation_work_order`, `resume_work_order`, `reschedule`.
- **Registration/availability:** standard work-order tools.
- **Handler:** the scheduler pauses and emits reasons; it does not silently work a blocked field.
- **Engine mutation:** order status becomes paused; no field access happens.
- **Scheduler/Night caller:** `runScheduler` on each tick.
- **Persisted state/invariants:** paused orders retain status and resume metadata.
- **Observation/alert:** `WORK_ORDER_PAUSED` with `advance_one_day` recovery, or the infrastructure code.
- **Ledger/NAV:** none directly; prevented fuel/wear spend.
- **Source symbol file:line:** `src/farmbench/engine/scheduler/index.ts:886-925`.
- **Evidence class:** source-verified.

## Verdict

**Functional, with a cached input.** Blocked work is paused with an actionable reason, and forced work requires an explicit override. The gate trusts a boolean refreshed once per agronomy tick rather than re-reading soil at dispatch (F3).
