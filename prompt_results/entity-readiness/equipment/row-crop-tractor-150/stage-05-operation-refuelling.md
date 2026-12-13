# Stage 5 - Operation, capacity, buffers and refuelling

Verdict: **Fully functional** (source-verified), with the F-EQ-03 speed caveat (RT1-04).

## Claim under test

The tractor burns 14 L/h from a 250 L tank; `refuel` draws from the 2000 L yard tank with a 5 L
reserve; diesel is 120c/L + 15c/L delivery with bulk 2% at 500 L and 5% at 1000 L; a mid-job
outage gates work with an actionable path; litres and cents are integers and prices are not
caller-controlled.

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| 14 L/h / 250 L | catalog row; `machinery-system.ts#fuelRateLPerHour` (775-794); `machinery.ts#machineFuelBurnL` (1621-1652) | source-verified |
| 5 L reserve, dry stalls | `#FUEL_TANK_RESERVE_L` (1461), `#fuelBurnAgainstReserve` (1562-1587); pause 590-600 | source-verified |
| Yard tank 2000 L | `#YARD_TANK_CAPACITY_L` (1455); `machinery-logistics.ts` 1030-1060 | source-verified |
| 120 + 15 cents | `src/farmbench/engine/fuel-pricing.ts` 21-23; `machinery.ts#dieselQuoteCentsPerL` (1492-1524) | source-verified |
| Bulk tiers | `fuel-pricing.ts#FUEL_BULK_DISCOUNT_TIERS` (15-18), `#fuelBulkDiscountRate` (26-34) | source-verified |
| Elevator +20 | `machinery.ts#ELEVATOR_PUMP_PREMIUM_CENTS_PER_L` (1458) | source-verified |
| Actionable refuel path | dry pause names refuel; `refuelToolEntry` (`machinery-logistics.ts` 828) | source-verified |
| No caller price | refuel prices from catalog/quote; no price argument in the schema | source-verified |

## Finding RT1-04 (Medium, retained F-EQ-03)

The catalog 30 kph rating is used for attachment/header switch travel
(`machinery.ts#travelSpeedKphFor` 843-860; `checkMachineConfigure` 975-984) while field-work time
is implement-governed (`src/farmbench/engine/physics.ts#wearHours`). Fix: use the catalog speed in
field time or document the narrower scope. Positive regression: a 0.5 h switch at 30 kph charges
15 km. Negative regression: field duration stays implement-governed.

## Notes

Full-tank endurance is ~17.9 h (250/14), ~17.5 h usable after the reserve.
