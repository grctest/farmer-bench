# Stage 5 - Operation, capacity, buffers and refuelling

Verdict: **Fully functional** (source-verified), with the F-EQ-03 speed caveat (RT3-04).

## Claim under test

26 L/h from a 500 L tank; `refuel` from the 2000 L yard tank with a 5 L reserve; 120c/L + 15c/L
delivery, bulk 2% at 500 L and 5% at 1000 L, elevator +20c/L; a mid-job outage gates work with an
actionable path; integer litres/cents and no caller price.

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| 26 L/h / 500 L | catalog row; `machinery-system.ts#fuelRateLPerHour` (775-794); `machinery.ts#machineFuelBurnL` (1621-1652) | source-verified |
| Reserve and dry stall | `#FUEL_TANK_RESERVE_L` (1461), `#fuelBurnAgainstReserve` (1562-1587); pause 590-600 | source-verified |
| Yard tank | `#YARD_TANK_CAPACITY_L` (1455); `machinery-logistics.ts` 1030-1060 | source-verified |
| Diesel quote | `src/farmbench/engine/fuel-pricing.ts` 21-23; `machinery.ts#dieselQuoteCentsPerL` (1492-1524) | source-verified |
| Bulk tiers | `fuel-pricing.ts#FUEL_BULK_DISCOUNT_TIERS` (15-18), `#fuelBulkDiscountRate` (26-34) | source-verified |
| Elevator premium | `machinery.ts#ELEVATOR_PUMP_PREMIUM_CENTS_PER_L` (1458) | source-verified |
| No caller price | no price argument in the refuel schema; quote from catalog/state | source-verified |

## Finding RT3-04 (Medium, retained F-EQ-03)

The catalog 30 kph rating governs attachment/header switch travel (`machinery.ts#travelSpeedKphFor`
843-860; `checkMachineConfigure` 975-984), not field-work duration (implement-governed,
`src/farmbench/engine/physics.ts#wearHours`). Fix: use the catalog speed in field time or publish
the narrower scope. Positive regression: a 0.5 h switch at 30 kph charges 15 km. Negative
regression: field duration stays implement-governed.

## Notes

Full-tank endurance ~19.2 h (500/26), ~19 h usable.
