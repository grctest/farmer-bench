# Stage 2: Work enabled and compatibility

Verdict: **Functional**.

Trace: `manage_forage` (`src/farmbench/tools/registry/forage.ts`) or
`start_work_order` → `createOperationWorkOrder`
(`src/farmbench/tools/registry-work-orders.ts:732-770`) →
`configure_machine` (`src/farmbench/tools/registry/machinery-configure.ts:225`)
→ `checkMachineConfigure` (`src/farmbench/engine/machinery.ts:885`) →
`machineCapabilityVerdict` (`src/farmbench/engine/scheduler/machine-capability.ts:124`)
→ dispatch.

## Evidence matrix

| Claim | Source evidence | Observed | Class |
|---|---|---|---|
| Binds baler, ≥75 hp tractor, operator, cut forage/straw | `machine-capability.ts:844-878`; `required_power_hp:75`; operator gate | Under-75 hp → `IMPLEMENT_INCOMPATIBLE` with the hp reason | source-verified |
| Underpowered rejection specific | `checkMachineConfigure` `machinery.ts:949-963`; `machine-capability.ts:870-880` | Code + reason | source-verified |
| Both attachments exposed, 0.5 h switch | row capabilities; `ATTACH_SWITCH_HOURS` `machinery.ts:814`; `machinery-configure.ts:622-640` | Matches | source-verified |
| No shadow registration | registry scan | One `manage_forage` entry and one work-order path per operation; no duplicate tool name | source-verified |
| Cannot work unattached | mounted-operation gate `machine-capability.ts:1074-1096`; bound-machine check for bale operations | Bare tractor refused | source-verified |
| Cannot bale without a windrow | `bale_forage` requires a `forage_field` plan (`registry-work-orders.ts:735-745`); windrow lookup in `baleForage` (`src/farmbench/engine/forage.ts:926`) returns `NOT_FOUND` | Yes | source-verified |

## Notes

- `bale_straw` settles through the haul-grain effect context
  (`registry-work-orders.ts:762`); `bale_forage` through the forage plan.
