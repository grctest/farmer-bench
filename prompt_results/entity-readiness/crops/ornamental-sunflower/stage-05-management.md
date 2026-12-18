# Stage 5 — Management practices: best and worst

Evidence class: **source-verified** (no runtime probe). Gates E/R/X/F/O/S/P.

## Gate summary

| Gate | Result | Note |
|---|---|---|
| Exposed | pass | seedbed/prep, spray, hire worker, start/activate work order, structure tools |
| Reachable | pass | inventory, cash, certifications, crew and capacity gates explicit |
| Executed | pass | interventions mutate soil/stand; blocked work queues or refuses recoverably |
| Effective | pass | stand quality, yield potential and grade move; hive is a real capacity input |
| Observable/recoverable | pass | rejection codes and enabling tools name the next action |
| Settled/durable | pass | labour/chemical postings and work-order state survive ticks |
| Repeatable/economical | pass (static) | cut labour books once per field/crop-year/cut |

## Evidence matrix

| Claim | Source symbol | Class |
|---|---|---|
| Warm/prepared seedbed | `crop-interventions.ts#plantingSeedbedFactor`; `applyPlantCompletion` consumes `field.seedbedPrepared`/`seedbedQuality` | source-verified |
| Correct population/depth | `crop-completion.ts#applyPlantCompletion` validates `seedUnits`/`populationFactor`; `planterDepthIn`, `downForcePsi`, plate/meter factors | source-verified |
| Hired hive is a real capacity input | `bees.ts#rentedHivesForField`, `#effectiveHives`; `agronomy-field-weather.ts#canonicalPollinationFactor` | source-verified |
| Scouting before spraying | `tools/registry-work-orders.ts#createSprayWorkOrder` (fresh scouting threshold), `pests.ts#CROP_SPRAY_WINDOWS` | source-verified |
| Label/PHI/REI compliance | `createSprayWorkOrder` strict label mode + certification/REI gates | source-verified |
| Flower cutter, not combine | `equipment.json#flower_cutter` (`crop_scope: [cut_flowers, sunflower_flowers]`); `scheduler/machine-capability.ts` rejects grain headers; `scheduler/index.ts#SPECIALTY_FOR_OPERATION.cut_flowers = flower_cutter` | source-verified |
| Cut crew + PPE + hours | `labor.ts#postFlowerCutLabour`, `#flowerCutHoursForAcres`, `#flowerCutHoursValueFactor`; `labour-compliance.ts#flowerCutPPEStocked` | source-verified |
| Blocked work recoverable | `COOLING_REQUIRED`, labour refusals and capacity failures queue the order or emit an actionable notice; no lot minted | source-verified |

## Complete trace

- **Public tool/action + schema:** `start_work_order operation=cut_flowers` (schema admits `operation`, `fieldId`, `operatorId`, `machineId`, `headerId`, `acres`, `cropId`); `activate_work_order`; `hire_worker`; `hire_contractor`; `manage_apiary`; `spray_field`; `manage_storage action=hold_flowers`; `build_structure structureKind=flower_cooler`.
- **Registration & availability:** each registered once (`tools/registry.ts`); scheduler phases M/A/E; specialty/credential gates via `SPECIALTY_FOR_OPERATION` and `operatorQualifiedForOperation`.
- **Handler:** `createOperationWorkOrder` binds a flower-scoped implement and operator or queues; `applyFlowerHarvestCompletion` is the settlement handler.
- **Engine mutation:** soil compaction/seedbed factors at planting; stand quality at spray/irrigation/hive; worker pay accrual and daily-hours seam at cut; cooler build posts capital.
- **Scheduler/Night caller:** `createSchedulerSystem` dispatches against `get_action_capacity`; Night closes quality and flower labour via `labor-system.ts#advanceFlowerEnterpriseNight`.
- **Persisted state & invariants:** work orders (status/bindings/pause reason), `extendedSystems.flowerCutLabour.postings`, worker hours; invariants check cut ledger and worker shift caps.
- **Observation/alert:** `get_action_capacity`, `get_work_order_resume`, `get_safety_status`, refusal notices with `enablingTool` (`repair_machine`, `hire_worker`, `build_structure`).
- **Ledger/NAV settlement:** wage liability and cooler capital posted once; no free machine pass for hand cuts.
- **Exact source symbols:** `scheduler/index.ts#SPECIALTY_FOR_OPERATION`; `scheduler/machine-capability.ts`; `labor.ts#postFlowerCutLabour`; `crop-completion.ts#applyFlowerHarvestCompletion`.

## Findings

None at this stage. Bad practices (cold/wet seedbed, untrafficable field, out-of-calibration planter, bloom insecticidal spray with hives, early/short cut, combine) each move persisted state or are refused with an actionable code.

**Stage verdict: fully functional.**
