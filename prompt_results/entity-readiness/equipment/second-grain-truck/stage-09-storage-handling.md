# Stage 9 - Interaction with storage/handling and the enterprise it serves

**Verdict: Fully functional** (source-verified).

## Required trace

| Element | Exact source symbol | Evidence |
|---|---|---|
| Bin free capacity gates an unload | `src/farmbench/engine/storage-logistics.ts#storageCapacityAvailable`, `#storedQuantityInStructure`; `src/farmbench/tools/registry/machinery-logistics.ts` (`unload_grain`) | source-verified |
| Elevator receiving structure resolves | `src/farmbench/engine/crop-haul.ts#applyHaulWorkOrder` (`ELEVATOR_RECEIVING_STRUCTURE_ID`) | source-verified |
| Two trucks cannot double-count one lot | `applyHaulWorkOrder` (`haulReceiptLotId(order.id)`, `hasHaulReceipt` idempotency; source lot is decremented) | source-verified |
| Safe-storage moisture and wet holding | `src/farmbench/engine/drying.ts#safeStorageMoisture` | source-verified |
| Dryer capacity can bottleneck | `src/farmbench/engine/drying.ts` (batch dryer rate) | source-verified |
| Contractor fallback | `src/farmbench/tools/registry/machinery.ts` (`get_contractor_market`); `src/farmbench/engine/equipment-acquisition.ts#contractorHireCents` | source-verified |

## Notes

- Each haul order consumes its own lot and produces its own `L-<order>-ELEV` receipt; a second truck cannot settle the same lot twice because the source quantity is decremented and the receipt id is order-derived.
- The elevator's receiving throughput (500 bu/h x 10 h) is shared by both trucks and by NPC deliveries; a dryer at its published rate can cap the value of extra truck capacity. That is the documented bottleneck, not a hidden one.
- Contractor hauling remains an available fallback, priced from the contractor market, when both trucks are out of service.
