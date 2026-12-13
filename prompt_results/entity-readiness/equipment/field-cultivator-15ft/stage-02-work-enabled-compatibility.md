# Stage 2: Work enabled and compatibility

Verdict: **Functional**.

Trace: `start_work_order` (`src/farmbench/tools/registry/scheduler.ts:336-363`)
with `operation:'till'` → `createOperationWorkOrder`
(`src/farmbench/tools/registry-work-orders.ts:531-610, 780-830`) →
`configure_machine` (`src/farmbench/tools/registry/machinery-configure.ts:225`)
→ `checkMachineConfigure` (`src/farmbench/engine/machinery.ts:885`) →
`machineCapabilityVerdict` (`src/farmbench/engine/scheduler/machine-capability.ts:124`)
→ dispatch.

## Evidence matrix

| Claim | Source evidence | Observed | Class |
|---|---|---|---|
| Binds cultivator, ≥150 hp tractor, operator, eligible field | `machine-capability.ts:844-878`; `required_power_hp:150`; activation operator gate | Under-150 hp → `IMPLEMENT_INCOMPATIBLE` with the hp reason | source-verified |
| Underpowered rejection specific | `checkMachineConfigure` `machinery.ts:949-963`; `machine-capability.ts:870-880` | Code + reason | source-verified |
| Attachment exposed, 0.5 h switch | `ATTACH_SWITCH_HOURS` `machinery.ts:814`; `machinery-configure.ts:622-640` | Matches | source-verified |
| No shadow `till` registration | registry scan | One till path; no duplicate tool name | source-verified |
| Cannot work unattached | mounted-operation gate `machine-capability.ts:1074-1096` | Bare tractor refused | source-verified |
| Field that forbids tillage refused | `tillage-policy.ts:81-110`; `registry-work-orders.ts:531-541`; invariant `invariants-extra.ts:2056` | `TILLAGE_SYSTEM_CONFLICT` on no-till/strip-till | source-verified |

## Notes

- No `working_speed_kph` in the catalog row, so the geometric plan uses the 6 kph
  published fallback (`src/farmbench/tools/registry-work-orders.ts:373, 977`).
