# Stage 5 - Operation, capacity, buffers and refuelling

**Verdict: Partially functional** (source-verified).

## Required trace

| Element | Exact source symbol | Evidence |
|---|---|---|
| 300 L tank, 0.35 L/km | catalog row; `src/farmbench/engine/machinery-system.ts#roadHaulBurnL` | source-verified |
| 5 L reserve floor | `src/farmbench/engine/machinery.ts#FUEL_TANK_RESERVE_L`, `#fuelBurnAgainstReserve` | source-verified |
| Refuel from 2,000 L yard tank, FIFO; shortfall scheduled next morning | `src/farmbench/tools/registry/machinery-logistics.ts` (`refuel`); `#YARD_TANK_CAPACITY_L` | source-verified |
| Two concurrent trucks cannot overdraw the yard tank | yard stock is drawn from persisted diesel lots and overflow is refused (`TANK_CAPACITY`) in the same handler | source-verified |
| Diesel 120 c/L + 15 c/L delivery; 2% at 500 L; 5% at 1,000 L; pump +20 c/L | `src/farmbench/engine/machinery.ts#dieselQuoteCentsPerL`; `src/farmbench/engine/fuel-pricing.ts#DIESEL_PRICE_CENTS_PER_L`, `#FUEL_DELIVERY_FEE_CENTS_PER_L`, `#FUEL_BULK_DISCOUNT_TIERS` | source-verified |
| Shared elevator queue | `src/farmbench/engine/elevator.ts#elevatorQueueWaitHours`, `#unifiedQueueIdleCostCents`; `src/farmbench/tools/registry/logistics.ts#unifiedReceivingQueue` | source-verified |

## Findings

- **S25-F03 (Medium)**: queue idle cents is computed and returned by `haul_load` and used as a deferral gate in `settle_elevator`, but the only ledger posting of queue idle is in `sell_spot` (`src/farmbench/tools/registry/markets-tool-sell-spot.ts`). The second truck shares the queue, so neither truck pays the quoted wait.
- **S25-F01 (Medium)**: `roadHaulBurnL` charges one-way distance per load; two trucks double that under-charge, they do not fix it.
- Refuelling is per machine ID and yard stock is shared; a second truck does not get a second yard tank. No runtime refuel was probed.
