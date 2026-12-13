# Stage 2 - Work enabled and compatibility

**Verdict: Fully functional** (source-verified).

## Required trace

| Element | Exact source symbol | Evidence |
|---|---|---|
| Truck carries `haul`, `unload_grain`, `transport_machine` | `src/farmbench/catalog/data/equipment.json`; `src/farmbench/catalog/equipment.ts#EQUIPMENT_OPERATIONS` | source-verified |
| Configure binds implements/headers only; no header may mount on a non-combine | `src/farmbench/engine/machinery.ts#checkMachineConfigure` | source-verified |
| Haul load gate: catalog `haul` capability, 25-short-ton payload (892 bu at 56 lb/bu), 80,000 lb GVW, Feb-Apr 15,000 lb per-axle limit | `src/farmbench/engine/crop-haul.ts#haulLoadGate`, `src/farmbench/engine/calibrated-livestock.ts#CALIBRATED_MACHINERY`, `#axleLimitLb` | source-verified |
| Activation-time repeat of GVW/axle/payload and the 150-mile CDL exemption | `src/farmbench/engine/scheduler/index.ts#haulComplianceVerdict`, `src/farmbench/tools/registry-work-order-activation.ts#activateOperationWorkOrder` | source-verified |
| Legal load moves bushels to buyer storage and increments elevator tickets | `src/farmbench/engine/crop-haul.ts#applyHaulWorkOrder`; `src/farmbench/tools/registry/logistics.ts` (`haul_load`) | source-verified |
| Elevator unload resolves lots and settlement | `src/farmbench/catalog/grain-handling.ts#loadGrainHandlingCatalog`; `src/farmbench/tools/registry/logistics.ts` (`settle_elevator`) | source-verified |

## Notes

- Over-limit orders are refused with specific codes (`PAYLOAD_EXCEEDED`, `GVW_BREACH`, `SPRING_FROST_AXLE_LIMIT` / `AXLE_FROST_LIMIT`) and an enabling tool (`reduce_bushels`, `reschedule`), not silently split or hauled.
- For this machine the payload cap (892 bu) binds before GVW (1,428 bu at 56 lb/bu); the spring axle cap (803 bu) binds first during months 2-4.
- `unload_grain` is the combine-tank-to-bin tool and requires `grainTankCapacityBu`; the truck has no grain tank, so it is correctly not a valid target for that action. The truck's own haul path is `haul_load` -> `settle_elevator`.
- The CDL gate derives distance from the persisted destination, not a caller `distanceKm`; a caller value is echoed as `ignoredArgs`.
