# Gate 1 — Triggerable and reachable

| Field | Value |
|---|---|
| Public tool/action | `haul_load`, haul scheduler path, booking/destination selection, `repair_machine`, `schedule_maintenance`, `refuel` |
| Schema | `haul_load` in `src/farmbench/tools/registry/logistics.ts:939`; load gate `haulLoadGate(machine, bushels, day, equipment)` |
| Availability | Truck catalog capabilities `haul`, `unload_grain`, `transport_machine`; truck slot via `capacityResourcesForState` |
| Handler | `[[src/farmbench/engine/crop-haul.ts#applyHaulWorkOrder]]` (`crop-haul.ts:464`) |
| Engine mutation | lot transfer to `L-<order.id>-ELEV`, handling fee, truck fuel/wear |
| Scheduler/Night | haul/transport_machine in `createSchedulerSystem`; road burn in `[[src/farmbench/engine/machinery-system.ts#roadHaulBurnL]]` |
| Persisted state | source lot, received lot, `chargedDistanceKm`, truck condition/fuel |
| Observation | `HAUL_SOURCE_UNAVAILABLE`, `HAUL_QUANTITY_REDUCED`, `TRAILER_CARRYOVER_BLOCKED`, load-gate codes |
| Recovery | split load, clean bed, repair, refuel, second truck, rebook |
| Buyer gate | elevator quality/grade at receipt |
| Settlement | `[[src/farmbench/engine/ledger.ts#postLedgerEntry]]` |
| Evidence class | source-verified |

Assessment: reachable. Overload, dirty trailer, missing source grain and dry tank
all have coded paths.
