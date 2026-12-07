# Gate 4 — Propagating

## Trace tuple

| Field | Value |
|---|---|
| Engine symbols | `[[src/farmbench/engine/machinery-system.ts#workingMachineId]]`, `[[src/farmbench/engine/machinery-system.ts#workingHeaderMachineId]]`, `pauseWorkOrder` |
| Caller chain | Breakdown set → `nextWorkOrders` mapping → `pauseWorkOrder(order,'operator','machine breakdown',...)` (`machinery-system.ts:559-573`) |
| Persisted state | `WorkOrderState.status = paused`, pause reason; paired machine `outOfService` |
| Observation/alert | Paused order visible via `get_work_orders` / observation views; `MACHINE_GROUNDED`, `IMPLEMENT_STRUCTURAL_BREAK` notices with `enablingTool`. |
| Evidence class | source-verified |

## Assessment

Passes for the tractor/implement pair. `brokenUnit` checks both
`order.machineId` and the resolved working implement id, so either half breaks
the same order (`machinery-system.ts:556-573`). Frozen ground pauses the order
with a `FROZEN_GROUND` notice (`machinery-system.ts:535-543`, `629-640`).

Spread to *other* fields/crew is indirect: a paused order consumes the same
shared machine capacity, so queued operations wait. I did not verify contractor
substitution or crew reassignment paths in this pass (unverified).
