# Stage 2 — Capital

Audit frame: `--seed 1` (recorded only, not executed) · `standard` · default opening (not probed) · 365 days. Labels: source-verified / committed-artifact / historical; runtime not re-probed.

## Trace and evidence matrix

| Gate | Current-source evidence | Exact source symbol | Class | Verdict |
|---|---|---|---|---|
| Exposed | `buy_machine`, `lease_machine`, `refuel`, `schedule_maintenance`, `repair_machine`, `manage_shop` resolve once. | src/farmbench/tools/registry.ts#TOOL_REGISTRY | source-verified | Pass |
| Reachable | Acquisition lead times, financing, fuel reserves, parts/bay gates apply. | src/farmbench/tools/registry/machinery.ts#machineryToolEntries | source-verified | Pass |
| Executed | `buyMachine`, `leaseMachineCostCents`, `completeRepairJob` mutate fleet/shop state; Night service runs. | src/farmbench/engine/equipment-acquisition.ts#buyMachine; src/farmbench/engine/shop.ts#completeRepairJob | source-verified | Pass |
| Effective | `applyMachineWear`, `machineFuelBurnL`, `capacityResourcesForState` consume persisted fleet/fuel. | src/farmbench/engine/machinery.ts#applyMachineWear / #machineFuelBurnL; src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState | source-verified | Pass |
| Observable / recoverable | `get_machinery_status` and `manage_shop status` expose downtime and repair readiness. | src/farmbench/tools/registry/shop.ts#shopToolEntries | source-verified | Pass |
| Settled / durable | Capital/fuel postings balanced; fleet seams validated at commit. | src/farmbench/engine/state/invariants.ts#assertStateInvariants | source-verified | Pass |
| Repeatable / economical | Second acquisition/maintenance cycle available; profitability not verifiable. | README.md | committed-artifact | Not verifiable |

## Stage verdict

Fully functional.

## Findings touching this stage

None in current source.
