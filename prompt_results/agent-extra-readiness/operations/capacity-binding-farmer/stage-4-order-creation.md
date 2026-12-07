# Stage 4: Order creation

Does `createPlantingWorkOrder` register intent without consuming seed?

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Yes | `plant_field` / planting tool |
| Reachable | Yes | Registry dispatch |
| Executed | Yes | Creates proposal then activates |
| Effective | Yes | Seed consumed only when bound |
| Observable | Yes | `workOrderStatus`, seed fields |
| Settled | Yes | Effect data persisted |
| Repeatable | Yes | Deterministic |

## Trace

- Implementation: `createPlantingWorkOrder`
  (`src/farmbench/tools/registry-work-order-planting.ts:577`).
- Creation: builds a `plant` operation order (`registry-work-order-planting.ts:1492-1501`).
- Seed availability (not consumption) is checked at creation when a catalog is present:
  `requireSeedInventoryForPlantOrder` (`registry-work-order-planting.ts:1515-1518`).
- Activation: `maybeActivateCropWorkOrder(...)` (`registry-work-order-planting.ts:1562-1564`).
- Seed consumption only when bound:
  `isBoundWorkOrder(result) && ... consumeSeedInventoryForPlantOrder(...)`
  (`registry-work-order-planting.ts:1565-1583`); `isBoundWorkOrder` requires code OK and status
  active/reserved (`registry-work-order-planting.ts:106-110`).
- Source symbol: `createPlantingWorkOrder` (`registry-work-order-planting.ts:577`).
- Evidence class: source-verified.

## Verdict

Functional. Creation is seed-neutral; the availability check is a precondition, not a spend.
See LOW F04-2 for the queued-order nuance.
