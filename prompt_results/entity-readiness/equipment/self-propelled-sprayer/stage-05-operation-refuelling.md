# Stage 5 - Operation, capacity, buffers and refuelling

Verdict: **Fully functional** (source-verified), with SP-04 (speed scope).

## Claim under test

12 L/h from 400 L; `refuel` from the 2000 L yard tank with a 5 L reserve; 120c/L + 15c/L delivery,
bulk 2% at 500 L and 5% at 1000 L, elevator +20c/L; mid-pass fuel/chemical outage gates work with an
actionable path; integer litres/cents, no caller price.

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| 12 L/h / 400 L | catalog row; `machinery-system.ts#fuelRateLPerHour` (775-794); `machinery.ts#machineFuelBurnL` (1621-1652) | source-verified |
| Reserve/dry stall | `#FUEL_TANK_RESERVE_L` (1461), `#fuelBurnAgainstReserve` (1562-1587); pause 590-600 | source-verified |
| Yard tank | `#YARD_TANK_CAPACITY_L` (1455); `machinery-logistics.ts` 1030-1060 | source-verified |
| Diesel quote | `src/farmbench/engine/fuel-pricing.ts` 21-23; `machinery.ts#dieselQuoteCentsPerL` (1492-1524) | source-verified |
| Bulk tiers | `fuel-pricing.ts#FUEL_BULK_DISCOUNT_TIERS` (15-18), `#fuelBulkDiscountRate` (26-34) | source-verified |
| Elevator premium | `machinery.ts#ELEVATOR_PUMP_PREMIUM_CENTS_PER_L` (1458) | source-verified |
| Chemical outage | spray requires product inventory; shortage blocks before consumption (`field-work.ts` description 374) | source-verified |
| No caller price | no price argument in the refuel schema; quote from catalog/state | source-verified |

## Finding SP-04 (Medium, retained F-EQ-03)

The sprayer publishes no `working_speed_kph`, so switch travel uses `FALLBACK_TRAVEL_SPEED_KMH` 8
(`machinery.ts#travelSpeedKphFor` 843-860) while field-work time is implement/geometry-governed
(`src/farmbench/engine/physics.ts#wearHours`). The catalog speed is not a field-work authority.
Fix: publish a field speed or state the narrow scope in the docs. Positive regression: a switch
trip charges `hours x 8 km`. Negative regression: field duration stays geometry-governed.

## Notes

Full-tank endurance ~33.3 h.
