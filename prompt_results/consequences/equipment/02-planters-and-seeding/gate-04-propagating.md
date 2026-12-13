# Gate 4 — Propagating

**Gate verdict: PASS.**

## Propagation paths (source-verified)

| From | To | Mechanism | Source |
|---|---|---|---|
| Planter breakdown | Same plant order | `broken.has(workingMachineId)` → order `paused_operator`; both power unit and implement are checked | [[src/farmbench/engine/machinery-system.ts#createMachinerySystem]] |
| Underpowered tractor | Binding refusal | `required_power_hp` vs bound `power_hp` → `IMPLEMENT_INCOMPATIBLE` | [[src/farmbench/engine/scheduler/machine-capability.ts#machineCapabilityVerdict]] |
| Wrong planter crop scope | Binding refusal | `crop_scope` mismatch at activation (`CROP_SCOPE_MISMATCH`) | same |
| Seed shortage | Order stays queued, alert | `SEED_INVENTORY_SHORTFALL` / `SEED_INVENTORY_SHORTAGE` with `order_input` | [[src/farmbench/engine/input-market.ts#requireSeedInventoryForPlantOrder]], [[src/farmbench/engine/scheduler/index.ts#createSchedulerSystem]] |
| Miscalibrated planter | Stand and later crop | population factor and seed quality folded into `cropStand`, carried into harvest and lot grade | [[src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion]] |
| Wet planting | Field and later seasons | `compaction` persisted on the field; yield drag via quality fold | [[src/farmbench/engine/crop-operations.ts#compactionAfterPass]] |
| Failed stand | Replant decision | `REPLANT_REQUIRED` with `replantEconomics`; replant order consumes seed again | [[src/farmbench/engine/timing-curves.ts#replantEconomics]] |
| Machine/crew slot | Shared capacity | `RESOURCE_HOLDING_STATUSES` holds bound machine; `CAPACITY_SHORTFALL` names `hire_contractor` | [[src/farmbench/engine/scheduler/work-orders.ts#RESOURCE_HOLDING_STATUSES]] |
| Seed lot | Work order and inventory | `inputMarketSeedConsumption.workOrderIds` prevents second consumption | [[src/farmbench/engine/input-market.ts#consumeSeedInventoryForPlantOrder]] |

## Non-propagation (bounded)

- Seed is not consumed by a queued order; only dispatch binds it.
- A zoned plant commits each zone once via commit bits, so a zone completion
  cannot double-apply.

## Evidence

Source-verified. No runtime probe.
