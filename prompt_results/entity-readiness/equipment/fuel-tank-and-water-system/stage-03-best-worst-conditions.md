# Stage 3 - Best and worst conditions

Verdict: **Fully functional** (source-verified; FS-01 covers the post-disposal case).

## Claim under test

Best is a full, cool tank bought in bulk before a busy week and a thawed accessible water point. Worst is a tank near the 5 L reserve during harvest, an elevator emergency fill at +20c/L, frozen stock water, or a flood-damaged pump. `dieselQuoteCentsPerL`, delivery scheduling, `machineFuelBurnL` and `waterFreezeFraction` must consume persisted state and weather, and `buildObservation` must publish tank level, reserve, price and freeze forecast before the agent runs dry or the stock freezes.

## Trace

| Condition | Live path | Class |
|---|---|---|
| Diesel price | `dieselQuoteCentsPerL` (`machinery.ts` 1492-1523): catalog base (120c fallback), supply shocks, macro/commodity coupling | source-verified |
| Delivery price | `fuelDeliveryCostCents` (`fuel-pricing.ts` 43-56): base + 15c/L fee, 2% at 500 L, 5% at 1,000 L | source-verified |
| Elevator premium | `ELEVATOR_PUMP_PREMIUM_CENTS_PER_L` 20 (`machinery.ts` 1458) charged by the pump source (`machinery-logistics.ts` 950-960) | source-verified |
| Reserve | `FUEL_TANK_RESERVE_L` 5 (`machinery.ts` 1461); `fuelBurnAgainstReserve` 1562-1582 never burns it; `machineCapabilityVerdict` refuses at/below reserve (`machine-capability.ts` 290-320) | source-verified |
| Water freeze | `waterFreezeFraction` from daily weather `tMinC`, zero when the trough is heated | source-verified |
| Observation | `lowFuelReserveObservation` (`machinery.ts` 1538-1553); `FUEL_RESERVE_LOW` alert (`machinery-system.ts` 2371); `get_machinery_status` tank/reserve/price fields (753); water status via `manage_water_ops`/herd detail | source-verified |

## Notes

- The +20c/L premium is a real cost of the pump source, not a notice; a bulk yard delivery avoids it.
- The bulk tiers are per delivery size (`litres >= 1000` -> 5%, else `>=500` -> 2%), not stackable.
