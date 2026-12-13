# Stage 5 - Operation, capacity, buffers and refuelling

Verdict: **Fully functional** (source-verified).

## Claim under test

32 L/h from 500 L and 350 bu before unloading; `refuel` from the 2000 L yard tank with a 5 L
reserve; 120c/L + 15c/L delivery, bulk 2%/5%, elevator +20c/L; a grain-tank-full or fuel outage gates
the pass with an actionable `unload_grain`/`refuel` path; bushels and cents are integers with no
caller price.

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| 32 L/h / 500 L / 350 bu | catalog row; `machinery-system.ts#fuelRateLPerHour` (775-794); `machinery.ts#machineFuelBurnL` (1621-1652) | source-verified |
| Reserve / dry stall | `#FUEL_TANK_RESERVE_L` (1461), `#fuelBurnAgainstReserve` (1562-1587); pause 590-600 | source-verified |
| Yard tank / diesel quote / tiers | `#YARD_TANK_CAPACITY_L` (1455); `machinery-logistics.ts` 1030-1060; `src/farmbench/engine/fuel-pricing.ts` 21-34; `machinery.ts#dieselQuoteCentsPerL` (1492-1524) | source-verified |
| Elevator premium | `machinery.ts#ELEVATOR_PUMP_PREMIUM_CENTS_PER_L` (1458) | source-verified |
| Grain tank bounds unload | `#splitGrainLotForUnload` (1865+); `unload_grain` tool draws exactly the moved bushels | source-verified |
| Full-tank gates the pass | work order stops when the tank is full and names the unload path | source-verified |
| No caller price | refuel/harvest price from catalog/market, not caller fields | source-verified |

## Notes

Full-tank endurance ~15.6 h. The partial-unload split is collision-checked and preserves quality fields, so a partial `unload_grain` cannot duplicate grain between the bin and the tank counter.
