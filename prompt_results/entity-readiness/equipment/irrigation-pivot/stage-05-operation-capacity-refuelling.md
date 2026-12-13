# Stage 5 - Operation, capacity, buffers and refuelling

**Verdict: Fully functional** (source-verified).

## Required trace

| Element | Exact source symbol | Evidence |
|---|---|---|
| No travel queue: installed asset works its field | `installedFieldId` binding (stage 2) | source-verified |
| Fuel burn 12 L/h against the 100 L tank | catalog row; `src/farmbench/engine/machinery.ts#machineFuelBurnL`; `#fuelBurnAgainstReserve` | source-verified |
| 5 L reserve floor | `#FUEL_TANK_RESERVE_L` | source-verified |
| Refuel from 2,000 L yard tank, pump +20 c/L | `src/farmbench/tools/registry/machinery-logistics.ts` (`refuel`); `#YARD_TANK_CAPACITY_L`, `#ELEVATOR_PUMP_PREMIUM_CENTS_PER_L` | source-verified |
| Diesel 120 c/L + 15 c/L; 2%/5% bulk tiers | `#dieselQuoteCentsPerL`; `src/farmbench/engine/fuel-pricing.ts#DIESEL_PRICE_CENTS_PER_L`, `#FUEL_DELIVERY_FEE_CENTS_PER_L`, `#FUEL_BULK_DISCOUNT_TIERS` | source-verified |
| Water buffer gates the pass | `src/farmbench/engine/water-rights.ts#checkIrrigationFeasibility` (water right acre-feet/well capacity) | source-verified |
| Depleted buffer has an actionable path | feasibility rejection data names the limit; recharge/right tools are the enabling path | source-verified |
| Integer litres/cents, no caller price | refuel parses integer litres; diesel price is engine-quoted | source-verified |

## Notes

- The pivot is field-bound with no freight or queue; its finite window is the growing season and its buffers are water-right capacity and the 100 L diesel tank.
- `irrigate_field` also posts the pumping cost (electricity per its description) at completion; the machine's diesel draw is separate and follows the hours-based rate.
- No runtime refuel or irrigation was probed.
