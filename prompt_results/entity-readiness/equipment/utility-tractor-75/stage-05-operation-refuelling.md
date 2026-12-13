# Stage 5 - Operation, capacity, buffers and refuelling

Verdict: **Fully functional** (source-verified), with the F-EQ-03 speed caveat (UT-04, retained from the brief).

## Claim under test

The tractor moves at 30 kph, burns 7 L/h from a 70 L tank; `refuel` draws from the 2000 L yard tank
with a 5 L reserve; `dieselQuoteCentsPerL` applies 120c/L + 15c/L delivery with bulk 2% at 500 L and
5% at 1000 L; a mid-job fuel outage gates work with an actionable refuel path; litres and cents are
integers with no caller-controlled price.

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| 30 kph / 7 L/h / 70 L | catalog row (`working_speed_kph: 30`, `fuel_l_per_hour: 7`, `fuel_capacity_l: 70`) | source-verified |
| Speed used for switching | `src/farmbench/engine/machinery.ts#travelSpeedKphFor` (843-860) | source-verified |
| Fuel rate from catalog | `src/farmbench/engine/machinery-system.ts#fuelRateLPerHour` (775-794) | source-verified |
| Burn formula | `machinery.ts#machineFuelBurnL` (1621-1652) | source-verified |
| 5 L reserve, dry stalls the order | `#FUEL_TANK_RESERVE_L` (1461), `#fuelBurnAgainstReserve` (1562-1587); pause at `machinery-system.ts` 590-600 (`machine refuel - tank dry`) | source-verified |
| Yard tank 2000 L | `#YARD_TANK_CAPACITY_L` (1455); `refuel` handler `machinery-logistics.ts` 1030-1060 | source-verified |
| Diesel quote 120 + 15 delivery | `src/farmbench/engine/fuel-pricing.ts#DIESEL_PRICE_CENTS_PER_L` (21), `#FUEL_DELIVERY_FEE_CENTS_PER_L` (23); `machinery.ts#dieselQuoteCentsPerL` (1492-1524) | source-verified |
| Bulk 2% / 5% | `fuel-pricing.ts#FUEL_BULK_DISCOUNT_TIERS` (15-18), `#fuelBulkDiscountRate` (26-34) | source-verified |
| Elevator premium +20c/L | `machinery.ts#ELEVATOR_PUMP_PREMIUM_CENTS_PER_L` (1458) | source-verified |
| Integer litres/cents, engine price | `refuel` handler rounds litres; price from catalog/quote, never a caller field | source-verified |
| Actionable refuel path | dry pause message names `machine refuel`; `refuel` tool is registered (`machinery-logistics.ts#refuelToolEntry` 828) | source-verified |

## Finding UT-04 (Medium, retained)

The brief's 30 kph travel expectation is only half live: `travelSpeedKphFor` feeds the
attachment/header switch trip (`checkMachineConfigure` 975-984), while field-work duration comes
from the implement geometry (`src/farmbench/engine/physics.ts#wearHours` and
`machinePhysicsForOrder`), not from the tractor's catalog speed. This is the F-EQ-03 caveat in the
prompt's implementation notes; no runtime probe was performed. Fix: either use the catalog speed
in the field-work time model or publish that it governs only switch travel.

Positive regression: a switch trip of 0.5 h at 30 kph charges 15 km. Negative regression: a field
pass's duration still matches implement width/speed, not 30 kph.

## Notes

Range at full tank is 10 h (70/7), i.e. 300 km at 30 kph. The 5 L reserve is unreachable, so usable
range is 9.3 h.
