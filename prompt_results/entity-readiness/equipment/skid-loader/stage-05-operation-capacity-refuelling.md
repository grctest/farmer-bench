# Stage 5 - Operation, capacity, buffers and refuelling

**Verdict: Fully functional** (source-verified).

## Required trace

| Element | Exact source symbol | Evidence |
|---|---|---|
| 5 L/h burn from the 70 L tank | catalog row; `src/farmbench/engine/machinery.ts#machineFuelBurnL`; `src/farmbench/engine/machinery-system.ts#workOrderFuelBurnL` | source-verified |
| 5 L reserve floor; dry tank stalls the order | `#FUEL_TANK_RESERVE_L`, `#fuelBurnAgainstReserve` | source-verified |
| Refuel from 2,000 L yard tank (FIFO diesel lots), shortfall delivered next morning; pump +20 c/L | `src/farmbench/tools/registry/machinery-logistics.ts` (`refuel`); `src/farmbench/engine/machinery.ts#YARD_TANK_CAPACITY_L`, `#ELEVATOR_PUMP_PREMIUM_CENTS_PER_L` | source-verified |
| Diesel quote 120 c/L + 15 c/L delivery; 2% at 500 L, 5% at 1,000 L | `#dieselQuoteCentsPerL`; `src/farmbench/engine/fuel-pricing.ts#DIESEL_PRICE_CENTS_PER_L`, `#FUEL_DELIVERY_FEE_CENTS_PER_L`, `#FUEL_BULK_DISCOUNT_TIERS` | source-verified |
| Fuel outage gates the job with a refuel path | machinery-system pause on `dry`; `#lowFuelReserveObservation` (`FUEL_RESERVE_LOW`) | source-verified |
| Integer litres/cents; no caller price | refuel parses integer litres; price from the engine quote | source-verified |

## Notes

- At 5 L/h and a 65 L usable tank, one fill is 13 hours of loader work; a long construction job needs a refuel or a yard draw.
- The loader has no road-haul role, so the 0.35 L/km path does not apply; burn is the hours-based catalog rate.
- No runtime refuel was probed.
