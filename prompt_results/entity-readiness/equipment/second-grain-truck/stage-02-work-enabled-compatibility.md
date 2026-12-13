# Stage 2 - Work enabled and compatibility (parallel binding)

**Verdict: Fully functional** (source-verified; parallelisation at dispatch level).

## Required trace

| Element | Exact source symbol | Evidence |
|---|---|---|
| `haul`, `unload_grain`, `transport_machine` capabilities | `src/farmbench/catalog/data/equipment.json`; `src/farmbench/catalog/equipment.ts#EQUIPMENT_OPERATIONS` | source-verified |
| Configure binds no header to a truck; incompatibility codes | `src/farmbench/engine/machinery.ts#checkMachineConfigure` | source-verified |
| Two trucks = two truck slots | `src/farmbench/engine/scheduler/capacity.ts#isTruckMachine`, `#TRUCK_OPERATIONS`, `#capacityResourcesFor` (`trucks: serviceableTrucks`, `truckHours: windowHours * resources.trucks`) | source-verified |
| One unit cannot be double-bound | `src/farmbench/engine/scheduler/capacity.ts#truckDoubleBookingRefusal`, `#TRUCK_DOUBLE_BOOKING_CODE` | source-verified |
| Payload/GVW/axle/CDL gates per load | `src/farmbench/engine/crop-haul.ts#haulLoadGate`; `src/farmbench/engine/scheduler/index.ts#haulComplianceVerdict`; `src/farmbench/tools/registry-work-order-activation.ts#activateOperationWorkOrder` | source-verified |
| Both trucks move bushels through the same receiving path | `src/farmbench/engine/crop-haul.ts#applyHaulWorkOrder`; `src/farmbench/tools/registry/logistics.ts` (`haul_load`, `settle_elevator`) | source-verified |

## Notes

- Parallelisation is real at the capacity layer: truck slots equal the count of serviceable `grain_truck*` machines, and the double-booking guard is per machine ID, so two distinct IDs can hold two live haul orders in the same tick. A single unit is refused with `TRUCK_ALREADY_BOUND`.
- The shared bottleneck is downstream: both loads count into `bookedDeliveryBu` and the elevator's unified queue (`src/farmbench/tools/registry/logistics.ts#unifiedReceivingQueue`), and both draw on one yard tank and one dryer. The second truck adds truck-hours, not elevator hours.
- Whether the extra truck actually delivers more bushels before the window closes is the economic claim; it is not established here (stage 12).
