# Stage 2: Work enabled and compatibility

Verdict: **Functional**.

Trace: `spray_field` (`src/farmbench/tools/registry/field-work.ts`) →
`createSprayWorkOrder` (`src/farmbench/tools/registry-work-orders.ts:1790`) →
`createOperationWorkOrder` → `configure_machine`
(`src/farmbench/tools/registry/machinery-configure.ts:225`) →
`checkMachineConfigure` (`src/farmbench/engine/machinery.ts:885`) →
`machineCapabilityVerdict` (`src/farmbench/engine/scheduler/machine-capability.ts:124`)
→ dispatch.

## Evidence matrix

| Claim | Source evidence | Observed | Class |
|---|---|---|---|
| Spray binds sprayer, ≥75 hp tractor, operator, labelled chemical | product/label checks `registry-work-orders.ts:1790-1990`; power gate `machine-capability.ts:844-878`; operator certification enforced at activation | Missing product/label/rate refused; operator needs `sprayer_applicator` + `wps_handler` + `spray_hand` | source-verified |
| Underpowered tractor rejected with a specific code | `checkMachineConfigure` `machinery.ts:949-963`; `machine-capability.ts:870-880` | `IMPLEMENT_INCOMPATIBLE` with the hp reason | source-verified |
| Attachment exposed, 0.5 h switch charged | `ATTACH_SWITCH_HOURS` `machinery.ts:814`; `machinery-configure.ts:622-640` | Matches | source-verified |
| No shadow `spray` registration | registry scan | One `spray_field` tool entry; no duplicate tool name | source-verified |
| Boom cannot work unattached | generic bound-machine check `machine-capability.ts:1074-1096` | Bare tractor without a spray-capable attachment → `NO_CAPABLE_EQUIPMENT` | source-verified |
| Cannot spray without chemical | `registry-work-orders.ts:1985-2005` | `QUEUED` + `INSUFFICIENT_INVENTORY` + `order_input`, or `UNKNOWN_ID`/`VALIDATION_ERROR` for a bad product | source-verified |
| Cannot spray without a crop to treat | spray booking validates the field and stand context; `LABEL_VIOLATION` for legal cuts `registry-work-orders.ts:2030-2080` | A standless field still records a pass; crop effect only applies when a stand exists (`applySprayWorkOrderCore` returns the field unchanged beyond residue when no stand) | source-verified |

## Notes

- Operator certifications are enforced at activation rather than booking, so an
  order can be created while the agent hires; the refusal names the missing
  qualification.
