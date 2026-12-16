# Gate 4 - Propagating

| Trace field | Evidence |
|---|---|
| Public tool/action | one truck down during harvest; one destination full |
| Engine | `scheduler/capacity.ts#capacityResourcesForState` counts serviceable grain truck slots; `#truckDoubleBookingRefusal` blocks a second live haul on the same truck; `logistics.ts#remainingReceivingBu`/`#receivingDestinationCapacities` expose per-destination free capacity; `crop-haul.ts#haulReservedQuantity` keeps non-terminal bushels out of other hauls/drying/sales. |
| Spread path | truck failure -> harvest starvation via full combine tank; source bin occupied; wet holding advances |
| Persistence | reservations, wet clocks, truck out-of-service |
| Observation | matrix capacities, tank-full/unload hints |
| Recovery | second truck, contractor, rebook destination |
| Buyer/disposal gate | destination capacity refusal |
| Ledger/NAV | repair/freight once |
| Exact source symbol | `scheduler/capacity.ts#truckDoubleBookingRefusal`; `market-sale-paths.ts#haulReservedQuantity` |
| Evidence class | source-verified |

**Verdict: PASS.**
