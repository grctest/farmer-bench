# Stage 05 — Management practices: best and worst

## Scope

Seedbed, population, depth, staged feeding, scouting, flower cutter and crew; blocked work recoverable; flower cutter enforced as a crop-scoped machine.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | pass | `plant_field`, `spray_field`, `fertilise_field`, `harvest_field`, `configure_machine`, `scout_field`, `manage_storage` |
| Reachable | pass | `flower_cutter` purchasable in `equipment.json` (scope `cut_flowers`, `sunflower_flowers`); crew + PPE gates in `postFlowerCutLabour`/`flowerCutPPEStocked` |
| Executed | pass | work-order completion dispatch, `applyCropWorkOrderCompletion`, `createHarvestWorkOrder`; scheduler binding via `machine-capability.ts` |
| Effective | pass | a grain combine header is refused for flowers (`flowerHarvestHeaderAllowed`, `IMPLEMENT_INCOMPATIBLE`); a bound flower-scoped cutter is required |
| Observable | partial | refusal codes carry `enablingTool: 'configure_machine'`; `hold_flowers`/`build_structure` recover; no cut-window alert (F-14) |
| Settled/durable | pass | work orders persist with `status/pausedReason`; refused completion returns a notice and does not pay or mint |
| Repeatable | pass | the cut order re-books each cycle; four cuts use the same stand |

## Trace

| Element | Detail | Evidence class |
|---|---|---|
| Public tool/action | `plant_field`, `harvest_field`, `configure_machine`, `spray_field` | source-verified |
| Schema | `plant_field` seed `seed-cut_flowers`, rate in seeds/ac; `harvest_field` fieldId/cropId; `configure_machine` header/machine binding | source-verified |
| Registration | `src/farmbench/tools/registry-work-order-planting.ts`, `.../registry-work-order-harvest.ts`, `.../registry/field-work.ts` | source-verified |
| Availability predicate | trafficable field; crop id in `CROP_IDS`; population within `seedPopulationBandFor` 30k–80k seeds/ac; blocked work returns `CODE` + `enablingTool` | source-verified |
| Handler | `createHarvestWorkOrder` → `scheduler` bind → `applyCropWorkOrderCompletion` → `applyHarvestCompletion` → `applyFlowerHarvestCompletion` | source-verified |
| Engine mutation | `applyPlantCompletion` (flowerCutting), `postFlowerCutLabour`, `settleCropNutrientsAtHarvest` | source-verified |
| Scheduler/Night caller | `src/farmbench/engine/scheduler/index.ts` (bind/activate), `work-orders.ts#WORK_ORDER_OPERATIONS` | source-verified |
| Persisted state/invariants | `order.status`, `pausedReason`, `field.cropStand.flowerCutting.cutsThisYear`; `invariants-advanced-systems.ts#flowerCutLedgerError` | source-verified |
| Observation/alert | refusal codes + enabling tools; `flowerCoolerAlerts`; field status `flowerCutting.enablingTool: 'harvest_field'` | source-verified |
| Ledger/NAV | `postFlowerCutLabour` posts `labor`/cash once per crop-year-cut; seed/input expenses post at booking | source-verified |
| Exact symbols | `src/farmbench/engine/scheduler/machine-capability.ts` (flower-scope gate, `flowerHarvestHeaderAllowed`), `src/farmbench/engine/application-constraints.ts#flowerHarvestHeaderAllowed`, `src/farmbench/engine/labor.ts#postFlowerCutLabour`, `#flowerCutHoursForAcres`, `src/farmbench/engine/labour-compliance.ts#flowerCutPPEStocked`, `src/farmbench/tools/registry-work-order-harvest.ts` (`isFlowerStand`, `flowerStandHarvestReady`) | source-verified |

## Detail

- Worst practice captured by code: planting into wet/frozen ground → `FIELD_NOT_TRAFFICABLE`; untrafficable harvest → `FIELD_NOT_TRAFFICABLE`; wrong machine → `IMPLEMENT_INCOMPATIBLE`; no flower cooler → order queued with `COOLING_REQUIRED` and the stand left intact; no crew/PPE → cut refused with a notice, no bunch lot minted.
- Good practice captured: prepared seedbed bonus (`plantingSeedbedFactor`), population band, staged N (`splitNitrogenEfficacy`), scouting prerequisite (`ENABLING_TOOL_REQUIRED`/`SCOUT_REQUIRED`) for crops with a pest profile, flower cutter + crew + PPE.

## Status

**Pass with gap** — management gates and machine scoping are live; observability of the cut window is missing (F-07/F-14). Evidence: `source-verified`; runtime not probed.
