# Stage 2 - Capital and fleet

Machinery acquisition, fuel, maintenance, repair and shop execution. Evidence **source-verified**; runtime not re-probed.

## Evidence matrix

| Gate | Detail | Source symbol | Evidence | Verdict |
| --- | --- | --- | --- | --- |
| Exposed | `buy_machine`, `lease_machine`, `refuel`, `schedule_maintenance` (`E`), `repair_machine`, `manage_shop` registered once | `src/farmbench/tools/registry/machinery.ts:1620`; `src/farmbench/tools/registry/shop.ts:27`; `#machineryToolEntries` | source-verified | Pass |
| Acquisition | Purchase prices and lease cost come from engine helpers; cash and capacity are checked | `src/farmbench/engine/equipment-acquisition.ts#buyMachine`, `#leaseMachineCostCents` | source-verified | Pass |
| Fuel | Fuel purchase and burn are engine-priced; `machineFuelBurnL` derives consumption from work, not caller input | `src/farmbench/engine/machinery.ts#machineFuelBurnL` | source-verified | Pass |
| Wear | `applyMachineWear` moves condition; cold/freezing operation multiplies wear by `COLD_WEAR_MULTIPLIER` (4) in the machinery system | `machinery.ts#applyMachineWear`, `#COLD_WEAR_MULTIPLIER`; `src/farmbench/engine/machinery-system.ts:455` | source-verified | Pass |
| Maintenance | Scheduled maintenance is an evening action; due service is executed by the machinery system on the tick | `machinery.ts:1620`; `src/farmbench/engine/machinery-system.ts#createMachinerySystem` | source-verified | Pass |
| Shop gates | `manage_shop` actions `due|order|open|complete|status`; parts/bay capacity and repair readiness gate completion, and `completeRepairJob` restores condition | `shop.ts:27`; `src/farmbench/engine/shop.ts#completeRepairJob` | source-verified | Pass |
| Capacity | Machine/implement/operator capacity is re-derived from state for work orders | `src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState` | source-verified | Pass |
| Downtime recovery | A broken machine pauses its order; the order can be resumed after repair with a qualified operator | `src/farmbench/engine/scheduler/index.ts`; `#resume` path | source-verified | Pass |
| Rejections | Insufficient cash, no bay/part, wrong phase, unknown machine are specific codes | `#machineryToolEntries`; `shop.ts` | source-verified | Pass |

## Notes

- Fuel, wear and repair are all engine-derived; no caller price or condition is read for settlement (source-verified).
- Cold-weather wear is a live multiplier in the machinery tick, not an unused constant (source-verified `machinery-system.ts:455`).
