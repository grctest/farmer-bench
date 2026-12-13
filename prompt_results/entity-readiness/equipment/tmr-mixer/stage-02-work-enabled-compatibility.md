# Stage 2 - Work enabled and compatibility

**Verdict: Fully functional** (source-verified).

## Required trace

| Element | Exact source symbol | Evidence |
|---|---|---|
| Single `mix_tmr` registration in domain `inputs`, phase `M/A/E` | `src/farmbench/tools/registry/inputs.ts` (`mix_tmr`, order 51.1) | source-verified |
| Handler binds a delivered, serviceable wagon | `mix_tmr` invoke (machine selection: `equipmentId === 'tmr_mixer'`, delivered, not grounded, not out of service, not laid up, service not overdue, lease not expired) | source-verified |
| Explicit `machineId` must be the wagon | `mix_tmr` (`bound machine is not a tmr_mixer` -> `NO_CAPABLE_EQUIPMENT`) | source-verified |
| Recovery tool named per cause | `mix_tmr` (`enablingTool`: `repair_machine`, `schedule_maintenance`, `buy_machine`, `get_machinery_status`) | source-verified |
| Configure treats the wagon as a tractor-mount implement | `src/farmbench/engine/machinery.ts#checkMachineConfigure`; catalog mount/power rules | source-verified |
| No shadow construct registration | `construct` is also a work-order operation (`src/farmbench/engine/scheduler/work-orders.ts`), but no second `mix_tmr` entry exists in the registry | source-verified |

## Notes

- `mix_tmr` is the live mixing action; the generic `construct` work order is a separate infrastructure path. An agent told the wagon "mixes" can reach `mix_tmr` with feed lots and a machine, and the refusals name the next tool.
- The wagon's `construct` capability is what the catalog declares; the ration loop is driven by `mix_tmr`, not by a construct effect.
