# Stage 5 - Operation, capacity, buffers and refuelling

**Verdict: Partially functional** (source-verified).

## Required trace

| Element | Exact source symbol | Evidence |
|---|---|---|
| Tank 300 L, 0.35 L/km road rate | `src/farmbench/catalog/data/equipment.json`; `src/farmbench/engine/machinery-system.ts#roadHaulBurnL` | source-verified |
| 5 L unreachable reserve floor; a dry tank stalls the order | `src/farmbench/engine/machinery.ts#FUEL_TANK_RESERVE_L`, `#fuelBurnAgainstReserve` | source-verified |
| Refuel from 2,000 L yard tank (FIFO lots), pump premium +20 c/L | `src/farmbench/tools/registry/machinery-logistics.ts` (`refuel`); `src/farmbench/engine/machinery.ts#YARD_TANK_CAPACITY_L`, `#ELEVATOR_PUMP_PREMIUM_CENTS_PER_L` | source-verified |
| Diesel quote 120 c/L base + 15 c/L delivery; bulk 2% at 500 L, 5% at 1,000 L | `src/farmbench/engine/machinery.ts#dieselQuoteCentsPerL`; `src/farmbench/engine/fuel-pricing.ts#DIESEL_PRICE_CENTS_PER_L`, `#FUEL_DELIVERY_FEE_CENTS_PER_L`, `#FUEL_BULK_DISCOUNT_TIERS` | source-verified |
| Elevator queue: wait hours from queued bu / 500 bu/h, deferral gate | `src/farmbench/engine/elevator.ts#elevatorQueueWaitHours`, `#elevatorQueueCost`, `#unifiedQueueIdleCostCents`; `src/farmbench/tools/registry/logistics.ts#unifiedReceivingQueue` | source-verified |
| Integer litres/km/cents; no caller price | refuel and haul handlers parse and clamp numeric args; price comes from the engine quote | source-verified |

## Findings

- **T25-F03 (Medium)**: `haul_load` computes `queueIdleCents` and returns it, and `settle_elevator` uses the queue only as a `DELIVERY_DEFERRED` gate; neither posts the idle charge to the ledger. Only `sell_spot` posts `queueIdleCostCents` (`src/farmbench/tools/registry/markets-tool-sell-spot.ts`). The queue wait is therefore a throughput constraint and a quoted figure, not a settled time cost on the truck's haul path.
- **T25-F01 (Medium)**: `roadHaulBurnL` charges `distance x rate x loads` where distance is the one-way destination distance (`haulDistanceKmForDest`). A multi-load haul pays the outbound leg once per load but never the return leg.
- Refuel is otherwise complete: a yard shortfall schedules a next-morning delivery, tank overfill is refused (`TANK_OVERFILL`), and winter grade clears the cold-start stamp.
- No runtime refuel or queue probe was performed.
