# Gate 1 — Triggerable and reachable

A public tool / work order / Night path must be able to create the omission,
delay, overload, contamination, exposure or failure for each asset.

**Gate verdict: PASS with named exceptions (spill, cleaning, contamination).**

## Per-asset verdict

| Asset | Triggerable? | Public path and exact source |
|---|---|---|
| `utility_tractor_75` | Yes | Bind: `start_work_order`/`activate_work_order` → `machineCapabilityVerdict` ([[src/farmbench/engine/scheduler/machine-capability.ts#machineCapabilityVerdict]]). Fuel: `refuel` ([[src/farmbench/tools/registry/machinery-logistics.ts#refuelToolEntry]]). Service: 100 h/500 km clocks ([[src/farmbench/engine/machinery.ts#machineServiceOverdue]]) auto-serviced at Night ([[src/farmbench/engine/machinery-system.ts#createMachinerySystem]] → `runScheduledMaintenance`). Break: seeded roll ([[src/farmbench/engine/machinery.ts#rollBreakdown]]). |
| `row_crop_tractor_150` | Yes | Same bind/fuel/service/break paths; opening unit is condition 55 with 5,800 engine hours (committed-artifact `equipment.json#starting_fleet`). |
| `row_crop_tractor_300` | Yes, after acquisition | `buy_machine`/`lease_machine` require T3 qualification via [[src/farmbench/engine/equipment-acquisition.ts#machineTierAllowedFor]]; catalog lead time 21 days. No phantom capacity before delivery: [[src/farmbench/engine/machinery.ts#machineDelivered]]. |
| `chisel_plow_12ft` | Yes | Attach with `configure_machine` ([[src/farmbench/tools/registry/machinery-configure.ts#configureMachineToolEntry]]) then bind a `till` order; implement wear/break via [[src/farmbench/engine/machinery-system.ts#tillageImplementBreakageHazard]]. |
| `field_cultivator_15ft` | Yes | Same as chisel plow; opening fleet unit at condition 60. |
| `subsoiler` | Yes, after acquisition | `buy_machine` (lead 7 days) or `lease_machine`; deep-rip settings via `start_work_order` `deepDepthCm`/`shankSpacingCm` ([[src/farmbench/tools/registry-work-orders.ts#createOperationWorkOrder]]). |

## Reachability checks performed

- Public tools exist in the assembled registry: `configure_machine`,
  `calibrate_equipment`, `repair_machine`, `schedule_maintenance`, `refuel`,
  `lay_up_machine`, `unlay_machine`, `draw_machine_from_layup`, `sell_machine`,
  `list_machine_auction`, `settle_machine_auction`, `relist_machine_auction`,
  `manage_shop`, `get_machinery_status`, `get_upkeep`, `defer_upkeep`,
  `complete_upkeep`, `hire_contractor` ([[src/farmbench/tools/registry/machinery.ts#machineryToolEntries]],
  [[src/farmbench/tools/registry.ts]]).
- Misuse is reachable: wrong-depth/pass till settings are accepted in bounds
  (5–20 cm, 1–3 passes) by `createOperationWorkOrder`; wet/frozen ground is
  reachable through persisted soil and `trafficOverride`; wrong implement is
  refused by the shared verdict (`IMPLEMENT_INCOMPATIBLE`).
- **Not reachable (finding):** the machine spill seam. `recordMachineSpill`
  ([[src/farmbench/engine/machinery.ts#recordMachineSpill]]) has **no caller**
  under `src/farmbench`; no public tool creates `MachineState.spill`, so
  [[src/farmbench/engine/machinery-system.ts#createMachinerySystem]]'s
  `settleMachineSpills` only consumes state that cannot be produced.
- **Not reachable (finding):** `clean_implement`
  ([[src/farmbench/tools/registry/machinery-logistics.ts#cleanImplementToolEntry]])
  is not imported or registered anywhere; `implementCleaningGate`,
  `foulingFuelUpliftPct` and `foulingWearUpliftPct` have no callers.
- **Not reachable (finding):** on-board fuel contamination.
  [[src/farmbench/engine/machinery.ts#stampMachineFuelQuality]] has no caller,
  so `fuelQualityUpliftPct` always reads 0.
- Fire is reachable: the Night ignition roll `rollMachineFireIgnition`
  (2%/machine-year, worked machines only) in
  [[src/farmbench/engine/machinery-system.ts#createMachinerySystem]] plus the
  catalog `fire` event path converge on
  [[src/farmbench/engine/machinery.ts#applyMachineFireDamage]].

## Evidence

Source-verified: all rows above. Committed-artifact: `equipment.json` machine and
starting-fleet rows. Runtime-probed: none. Historical: prior run's claims were
not used.
