# Stage 9 - Interaction with storage/handling and the enterprise it serves

**Verdict: Fully functional** (source-verified).

## Required trace

| Element | Exact source symbol | Evidence |
|---|---|---|
| Bin free capacity gates an unload | `src/farmbench/engine/storage-logistics.ts#storageCapacityAvailable`, `#storedQuantityInStructure`; `src/farmbench/tools/registry/machinery-logistics.ts` (`unload_grain`, `TANK_CAPACITY`) | source-verified |
| Elevator receiving resolves to the elevator structure | `src/farmbench/engine/crop-haul.ts#applyHaulWorkOrder` (`ELEVATOR_RECEIVING_STRUCTURE_ID`) | source-verified |
| Handling fee posted per bushel | `src/farmbench/engine/elevator.ts#ELEVATOR_HANDLING_CENTS_PER_BU`, `#handlingFeeCents`; `applyHaulWorkOrder` (`storage`/`cash`) | source-verified |
| Safe-storage moisture on arrival | `src/farmbench/engine/drying.ts#safeStorageMoisture` | source-verified |
| Trailer carryover blocks a mixed load until cleanout | `src/farmbench/engine/crop-haul.ts#trailerCarryoverBlocked`, `#TRAILER_CARRYOVER_DOCK_RATE`, `#TRAILER_BED_CLEANOUT_COST_CENTS` | source-verified |
| Pest-contaminated lot refused at haul | `src/farmbench/engine/storage-logistics.ts#storagePestBuyerGate` | source-verified |
| No grain arrives from a haul that never ran | `applyHaulWorkOrder` returns `HAUL_SOURCE_UNAVAILABLE` when the lot has no bushels and posts no received lot | source-verified |
| Contractor hauling fallback | `src/farmbench/tools/registry/machinery.ts` (`get_contractor_market`), `src/farmbench/engine/equipment-acquisition.ts#contractorHireCents` | source-verified |

## Notes

- The haul is single-shot per order: `haulReceiptLotId(order.id)` plus `hasHaulReceipt` make the received lot id the persisted idempotency key, so both completion paths cannot mint two tickets.
- The received lot carries quality facts (moisture, test weight, grade, storage quality, heat damage, DON/Fusarium, germination, bruise/bird/sprout damage) so settlement prices the same grain that left the farm.
- Dryer capacity and heat damage are audited under the grain-dryer entity; here the truck only depends on the receiving structure and the handling profile.
