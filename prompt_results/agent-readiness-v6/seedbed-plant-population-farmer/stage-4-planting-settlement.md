# Stage 4 -- Planting settlement

Activation with `machine_id`/`machineId` and `operator`/`operatorId`/`operator_id`, or
automatic binding/queueing; seed debit; completion into a stand.

Fixed setup: seed 42, current ruleset, opening scenario "standard diversified farm",
horizon 365 days. Runtime: not re-probed.

## Evidence matrix

| Gate | Result | Evidence |
| --- | --- | --- |
| Exposed | pass | `plant_field` |
| Reachable | pass | `*` phase |
| Executed | pass | `maybeActivateCropWorkOrder` -> `bindRunnableCropWorkOrder` |
| Effective | pass | seed charged only on bound order (`registry-work-order-planting.ts:1569`) |
| Observable/recoverable | pass | queue/active status, `enablingTool`, `activate_work_order` |
| Settled/durable | pass | `applyCropWorkOrderCompletion` (`crop-completion.ts:1663`) -> `createCropStand` (`phenology.ts:374`) |
| Repeatable/economical | not verified | no run |

## Trace

- Tool/action: `plant_field`, activation via `maybeActivateCropWorkOrder`.
- Binding/queue: `bindRunnableCropWorkOrder` (`registry-work-order-zones.ts:269`) when neither
  machine nor operator is supplied (`registry-work-orders.ts:2514`); a fully booked fleet
  queues the order rather than leaving a charged `proposed` order.
- Seed: `requireSeedInventoryForPlantOrder` before booking (`:1516`);
  `consumeSeedInventoryForPlantOrder` only when `isBoundWorkOrder` (`:1571`).
- Completion: `applyCropWorkOrderCompletion` (`crop-completion.ts:1663`) -> `createCropStand`
  (`phenology.ts:374`).
- Persisted state: work-order status, seed inventory, stand record.
- Source symbol: `src/farmbench/tools/registry-work-orders.ts#maybeActivateCropWorkOrder`,
  `src/farmbench/tools/registry-work-order-zones.ts#bindRunnableCropWorkOrder`,
  `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion`,
  `src/farmbench/engine/phenology.ts#createCropStand`.
- Evidence class: **source-verified**.
