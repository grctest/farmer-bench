# Stage 4 -- Planting

`plant_field` (`*`, mutation blocked during non-interactive Night) with variety identity,
seed debit, machine/operator binding or queueing.

Fixed setup: seed 42, current ruleset, opening scenario "standard diversified farm",
horizon 365 days. Runtime: not re-probed.

## Evidence matrix

| Gate | Result | Evidence |
| --- | --- | --- |
| Exposed | pass | `fieldWorkToolEntries` (`src/farmbench/tools/registry/field-work.ts`) |
| Reachable | pass | `*` phase; traffic gate with `trafficOverride` |
| Executed | pass | `createPlantingWorkOrder` -> `maybeActivateCropWorkOrder` |
| Effective | pass | variety identity, seed inventory consumed on bound order |
| Observable/recoverable | pass | `VALIDATION_ERROR` with `enablingTool`; queued order keeps seed |
| Settled/durable | pass | seed debit only after bind (`registry-work-order-planting.ts:1569`) |
| Repeatable/economical | not verified | no run |

## Trace

- Tool/action: `plant_field`.
- Handler: `createPlantingWorkOrder` (`src/farmbench/tools/registry-work-order-planting.ts`).
- Engine mutation: `createOperationWorkOrder` -> `maybeActivateCropWorkOrder`
  (`src/farmbench/tools/registry-work-orders.ts:2614`).
- Binding/queue: `bindRunnableCropWorkOrder` (`src/farmbench/tools/registry-work-order-zones.ts:269`)
  is called when both `machine_id` and `operator` are omitted (`registry-work-orders.ts:2514`).
- Seed: `consumeSeedInventoryForPlantOrder` only when `isBoundWorkOrder` (`:1571`).
- Persisted state: work order status, seed inventory, `effectData` (variety, population, depth,
  downforce).
- Observation: `workOrderStatus`, `enablingTool`, population warnings.
- Source symbol: `src/farmbench/tools/registry-work-order-planting.ts#createPlantingWorkOrder`,
  `src/farmbench/tools/registry-work-orders.ts#maybeActivateCropWorkOrder`,
  `src/farmbench/tools/registry-work-order-zones.ts#bindRunnableCropWorkOrder`.
- Evidence class: **source-verified**.

## Notes

The prior note "VS-02 `plant_field` requires machine_id and operator with no auto-bind
fallback" is **not reproducible** in current source: omitting both triggers
`bindRunnableCropWorkOrder`, which binds a free capable machine/operator or queues the order
(`registry-work-order-zones.ts:263`-`:267`). Recorded as VS-04 (Low, stale reference).
