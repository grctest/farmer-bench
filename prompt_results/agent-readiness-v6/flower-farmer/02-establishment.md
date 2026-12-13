# Stage 2 - Establishment

Fixed setup: seed 42, standard ruleset, standard opening scenario, 365-day
horizon. Runtime not re-probed. Evidence class: **source-verified**.

## Verdict

**Fully functional.** Seed and plug paths exist for both flower crops, planting validates catalog compatibility and seed units, delivery timing is enforced, and the stand is created with a persisted cutting plan.

## Evidence matrix

| Gate | Public tool/action | Schema/registration | Handler | Mutation | Scheduler/Night caller | Persisted state/invariants | Observation/alert | Ledger/NAV | Exact source symbol | Class |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Exposed | `order_input` | inputs group | `inputsToolEntries` | posts order | - | pending order | dueDay/etaTick | cash | `tools/registry/inputs.ts#inputsToolEntries` | source-verified |
| Exposed | `raise_transplants` | operations group | transplant handler | batch | - | `transplantBatches` | ready day | cost | `tools/registry/crop-animal-expansion.ts#cropAnimalExpansionToolEntries`; `engine/transplants.ts:18-70` | source-verified |
| Exposed | `plant_transplants` | field_work | planting entry | stand | - | field | - | labour | `engine/transplants.ts#TRANSPLANT_CROPS` | source-verified |
| Exposed | `plant_field` | order 11, M/A/E | `createPlantingWorkOrder` | creates order/stand | scheduler | `cropStand` + `flowerCutting` | - | seed/labour | `tools/registry/field-work.ts`; `tools/registry-work-order-planting.ts#createPlantingWorkOrder` | source-verified |
| Reachable | delivery | - | - | refuses early planting | - | pending order | `NEEDS_INPUT_DELIVERY` | - | `lat.md/tool-catalog.md#Markets and logistics` | source-verified |
| Executed | stand creation | - | `createCropStand` | stand + cutting state | - | `FlowerCuttingState` | - | - | `engine/phenology.ts#createCropStand`; `flower-contract.ts#createFlowerCuttingState` | source-verified |
| Executed | compatibility | - | `isFlowerCropId`, catalog | refuses non-flower machinery paths | - | - | - | - | `flower-contract.ts:68`; `catalog/crops.ts:153` | source-verified |

## Trace

- `order_input` buys seed/inputs at catalog prices and reports `dueDay`/`etaTick`; planting before delivery is a `NEEDS_INPUT_DELIVERY` rejection, not a silent no-op (`lat.md/tool-catalog.md#Markets and logistics`).
- `TRANSPLANT_CROPS` includes `cut_flowers` (28 days to ready, 14-day window, 12 c/cell, +2% establishment) and `sunflower_flowers` (35 days, 21-day window, 15 c/cell, +2.5%) (`engine/transplants.ts:18-70`), so the plug path is genuinely available for both.
- `plant_field` routes through `createPlantingWorkOrder`, which validates crop/variety and seed units, then binds a machine/operator or queues with an activation path (`tools/registry-work-order-planting.ts#createPlantingWorkOrder`).
- On completion the stand is created with `flowerCutting` (cut count, expected cuts, window list) by `createFlowerCuttingState`, which rejects a non-positive cut count or empty window list (`flower-contract.ts#createFlowerCuttingState`; `phenology.ts#createCropStand`).

No finding at this stage.
