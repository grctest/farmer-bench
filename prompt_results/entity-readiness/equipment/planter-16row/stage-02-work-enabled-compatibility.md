# Stage 2: Work enabled and compatibility

Verdict: **Functional**.

Trace: `plant_field` (`src/farmbench/tools/registry/field-work.ts:290`) →
`createPlantingWorkOrder` (`src/farmbench/tools/registry-work-order-planting.ts:607`)
→ `createOperationWorkOrder` → attachment geometry/capacity →
`configure_machine` (`src/farmbench/tools/registry/machinery-configure.ts:225`)
→ `checkMachineConfigure` (`src/farmbench/engine/machinery.ts:885`) →
`activate_work_order` (`registry-work-order-activation.ts`) →
`machineCapabilityVerdict` (`src/farmbench/engine/scheduler/machine-capability.ts:124`)
→ scheduler dispatch.

## Evidence matrix

| Claim | Source evidence | Observed | Class |
|---|---|---|---|
| `plant` binds planter, tractor ≥150 hp, operator, seed | capability verdict power check `machine-capability.ts:844-878`; `required_power_hp:150` row | An attachment-over-150 hp mismatch returns `IMPLEMENT_INCOMPATIBLE` with the hp reason | source-verified |
| Underpowered tractor rejected with a specific code | `checkMachineConfigure` `machinery.ts:949-963`; `machine-capability.ts:870-880` | `IMPLEMENT_INCOMPATIBLE` + `implement needs 150 hp but the power unit offers N hp` | source-verified |
| Attachment exposed and switch time 0.5 h charged | `ATTACH_SWITCH_HOURS` `machinery.ts:814`; configure handler writes `switchHoursPending` and worker hours `machinery-configure.ts:620-640` | 0.5 h added to the bound order, operator hours recorded when a hired hand does it | source-verified |
| No shadow `plant` registration | registry scan of `src/farmbench/tools` | Exactly one `plant_field` entry; no duplicate tool name | source-verified |
| Cannot plant unattached or without seed | `machine-capability.ts:1074-1096` generic bound-machine check; seed requirement `src/farmbench/engine/scheduler/index.ts:1419-1448` (`SEED_INVENTORY_SHORTFALL`, `order_input`) | Bare tractor refused `NO_CAPABLE_EQUIPMENT`; missing seed leaves the order queued | source-verified |
| Operator required | `plant_field` schema and dispatch; `operatorQualifiedForOperation` `scheduler/index.ts` | Hiring crew does not remove the operator requirement | source-verified |

## Notes

- The planter is an attachment; the work order binds the tractor as `machineId`
  and the planter through `configuredAttachmentId`/`configure.attachmentId`.
  Binding the planter itself as the power unit is refused by the same hp check
  (it has `power_hp: null`).
