# Stage 3 - Operation vocabulary

Is `WORK_ORDER_OPERATIONS` the complete set accepted by tools?

## What works

- `WORK_ORDER_OPERATIONS` (`src/farmbench/engine/scheduler/work-orders.ts:70-100`) is the typed union `WorkOrderOperation` (`:103`) used by `WorkOrderState.operation` and every creator, so TS rejects an operation outside the list at compile time.
- The generic `start_work_order` tool validates the caller's operation against the list at runtime (`src/farmbench/tools/registry-work-orders.ts:475`), returning a validation error instead of minting an unknown order.
- The invariant gate rejects persisted orders whose operation is outside the list (`src/farmbench/engine/state/invariants.ts:839-841`).
- Specialized creators use the same vocabulary: `till`, `plant`, `fertilize`, `spray`, `irrigate_run`, `harvest`, `haul`, `construct`, `verify_field`, `winterise_irrigation`, `mow_forage`, `cut_flowers`, `milking`, etc. A scan of operation literals in the tree found only members of the list.

## What is broken or missing

- Two operations are deliberately reserved with no minting tool today: `store_grain` and `draw_grain` (`work-orders.ts:95-99`). The comment says storage tools reject capacity failures instead of minting a queue-backed order. That is a documented reservation, not a defect, but it means the vocabulary is a superset of what any tool can create.
- Completeness in the other direction is only enforced by types plus the two runtime checks; a creator that receives an untyped operation (from tool args) without going through `start_work_order` could pass an arbitrary string. The specialized creators read fixed literals, so no such path was found.

## How to fix

- No fix required. Optional: add a single `isWorkOrderOperation(value): value is WorkOrderOperation` guard and use it in every creator that reads an operation from caller args, so the runtime check is not unique to `start_work_order`.

## Evidence

- `src/farmbench/engine/scheduler/work-orders.ts:70-103`; `src/farmbench/tools/registry-work-orders.ts:475`; `src/farmbench/engine/state/invariants.ts:839-841`.
- `lat.md/scheduler.md#Work orders`.
- Runtime: not re-probed.
