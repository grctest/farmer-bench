# Stage 2 - Acquisition and planting

Config: seed 1 (no run executed), `realism_v1`, `standard` opening, 365 days / 1,460 ticks.

## Gates

| Gate | Result | Basis |
|---|---|---|
| Exposed | Pass | `order_input` and `plant_field` are registered once. |
| Reachable | Partial | Seed catalog ids must exist for potato/sugar beet; planting needs seed inventory delivered, a machine and an operator. |
| Executed | Pass (source) | Work-order creation and activation paths exist. |
| Effective | Pass (source) | Planting consumes seed and opens a stand. |
| Observable/recoverable | Pass | `NEEDS_INPUT_DELIVERY`, queued order with `activate_work_order` hint. |
| Settled/durable | Pass (source) | Seed expense posts once when an order binds. |
| Repeatable/economical | Not established | No run. |

## Evidence matrix

| Claim | Source symbol | Class |
|---|---|---|
| Input order tool is registered | `src/farmbench/tools/registry/inputs.ts#inputsToolEntries` | SV |
| Planting is a registered field-work verb | `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries` | SV |
| Planting work order validates variety, seed units and population | `src/farmbench/tools/registry-work-order-planting.ts#createPlantingWorkOrder`, `#createZonedPlantingWorkOrder` | SV |
| Seed is consumed once when a queued order binds | `src/farmbench/engine/scheduler/index.ts#runScheduler` | SV |
| Undelivered seed is an explicit rejection | docs `lat.md/tool-catalog.md#Markets and logistics` (`NEEDS_INPUT_DELIVERY`) | SV |
| Rotation interval for potato/sugar beet is 3 years | `src/farmbench/engine/crop-quality.ts#ROTATION_INTERVAL_YEARS` | SV |

## Trace

- Tools/schema: `order_input` (M/A/E), `plant_field` (`*`), `activate_work_order` (scheduler).
- Availability: planting requires a field without a stand, seed in inventory after next-morning delivery, and qualified machine/operator.
- Handler/engine mutation: `createPlantingWorkOrder` -> `plantZone`/legacy stand creation; seed lot identity stamped on the stand.
- Scheduler/Night caller: `src/farmbench/engine/scheduler/index.ts#runScheduler` consumes matching seed and posts the expense once.
- Persisted state/invariants: `CropStand` with planting day, variety and maturity; seed lot removed from inventory.
- Observation/alert: pending input orders are listed in `Observation.pendingInputs`; a queued order stays visible with an activation hint.
- Ledger/NAV settlement: seed expense to `seed`/`cash` once.
- Rejection/recovery: `NEEDS_INPUT_DELIVERY` names `order_input`; activate path revalidates.

## Notes

`lat.md/crop-operations.md#Hauling and storage` documents that planting before delivery is a `NEEDS_INPUT_DELIVERY` rejection rather than a silent no-op. Root crops share the general planting path; no root-specific seed SKU gate beyond the catalog was found in this pass (see `F24-03` in findings for the catalog-id check depth).
