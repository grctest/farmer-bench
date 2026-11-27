# Stage 3 — Operation vocabulary

## Question

Is `WORK_ORDER_OPERATIONS` the complete set accepted by tools?

## Intended contract (docs)

`lat.md/scheduler.md#Work orders` (line 11) names `WORK_ORDER_OPERATIONS` as the enumeration of supported operations. `lat.md/tool-domains.md#Work-order tools` (lines 27–29) says work-order tools expose create/activate/pause/resume/cancel/terminate, and that per-operation variants live in separate registry files. `lat.md/tool-plumbing.md#Work-order variants` lists those variant files.

## What works

- `WORK_ORDER_OPERATIONS` (`work-orders.ts:15-38`) is a closed 22-value tuple; probe1 printed all 22 (`till … bale_forage`).
- The generic creation path enforces it: `registry-work-orders.ts#createOperationWorkOrder:184` returns `VALIDATION_ERROR` for any operation not in the set. Probe2 confirmed `start_work_order {operation:'irrigate'}` → `VALIDATION_ERROR {operation:'irrigate'}`; the authoritative variant is `irrigate_run`, not `irrigate`.
- The exported type `WorkOrderOperation` derives from the constant, so a new operation must be added there to compile through the engine.
- Many operations have both a producer and a settlement consumer, e.g. `mulch`/`stone_pick` in `crop-operations.ts:1182,1207` and `zone-commit.ts:129,154`; `construct` is produced in `agronomy.ts:654`; `winterise_irrigation`, `terminate_cover`, `bale_forage`, `irrigate_run` each appear in tool registries and engine consumers.

## What is broken or missing for an AI agent

- **`unload_grain` is accepted but has no consumer.** Grep across `src/` shows it only in `WORK_ORDER_OPERATIONS` (`work-orders.ts:24`) and as a machine capability in `catalog/equipment.ts:18`. No tool-specific builder, scheduler branch, or crop/livestock settlement reads `order.operation === 'unload_grain'`. An inline seed-1 probe confirmed `start_work_order {operation:'unload_grain'}` returns `OK id=WO-001`, so an agent can create an order the runtime will never settle — it advances to `complete` with no effect and no observable outcome. This is a dead column in the advertised vocabulary.
- **The vocabulary is a flat list, not a per-domain capability map.** The agent sees 22 operation strings but nothing indicates which field operations need an `effectData` producer (e.g. `plant` requires `plant_field`, `spray` requires `spray_field` — probe3 `start_work_order {operation:'plant'}` → `VALIDATION_ERROR "plant requires its crop-specific tool"`). Several operations are only reachable through specialist tools, which the flat constant does not convey.

## Fix

1. Either implement an `unload_grain` settlement branch (route to the elevator/haul settlement path and post the ledger entry) or remove it from `WORK_ORDER_OPERATIONS` and `catalog/equipment.ts#EQUIPMENT_OPERATIONS`; add a test that every declared operation has at least one producer and one consumer.
2. Publish a derived `operation → requiredTool / requiresEffectData` map alongside `WORK_ORDER_OPERATIONS` (e.g. through `get_work_orders` or a new read-only tool) so an agent does not discover specialist requirements by trial and error.

## Evidence citations

`src/farmbench/engine/scheduler/work-orders.ts#WORK_ORDER_OPERATIONS:15-38`, `#WorkOrderOperation:41`; `src/farmbench/tools/registry-work-orders.ts#createOperationWorkOrder:184`; `src/farmbench/catalog/equipment.ts:18`; `src/farmbench/engine/crop-operations.ts:1182,1207`; `src/farmbench/engine/scheduler/zone-commit.ts:129,154`; probe1 `OPERATIONS`; probe2 `badOperation`; probe3 `rebindViaStart`; inline `start_work_order` operation sweep.
