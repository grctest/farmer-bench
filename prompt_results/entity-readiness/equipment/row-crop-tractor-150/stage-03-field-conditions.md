# Stage 3 - Best and worst field conditions

Verdict: **Partially functional** (RT1-02, RT1-03).

## Claim under test

Wear is `min(5, hours x wearFactor x 0.1 x weatherMultiplier)` with cold wear factor 2 vs warm 0.5;
mud at water >= 0.85 is x2.5, frozen below 2 C is x1.6, forced untrafficable x1.5; grounding stops
impossible work; fuel debits 14 L/h against the 250 L tank.

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| Wear formula | `src/farmbench/engine/machinery.ts#applyMachineWear` (301-341) | source-verified |
| Mud 2.5 / frozen 1.6 / forced 1.5 | `#weatherWearMultiplier` (218-242); constants 198-214 | source-verified |
| Cold wear factor | `src/farmbench/engine/machinery-system.ts` 454-455: `freezing ? COLD_WEAR_MULTIPLIER : 0.5`; `COLD_WEAR_MULTIPLIER` = 4 (`machinery.ts` 206) | source-verified |
| Grounded below 40 | `#machineGrounded` (758-761), `#GROUNDED_CONDITION` (689) | source-verified |
| 14 L/h from catalog | `machinery-system.ts#fuelRateLPerHour` (775-794); catalog row; `#machineFuelBurnL` (1621-1652) | source-verified |
| 250 L tank | catalog `fuel_capacity_l: 250`; `buy_machine` `catalogFuelStamp` | source-verified |
| 5 L reserve / dry stall | `#FUEL_TANK_RESERVE_L` (1461), `#fuelBurnAgainstReserve` (1562-1587); pause 590-600 | source-verified |

## Findings

### RT1-02 (Low) - cold wear factor is 4, not the brief's 2

`COLD_WEAR_MULTIPLIER` is 4 (`machinery.ts` 206), applied when freezing versus 0.5 otherwise.
The brief says 2; `lat.md` does not pin the value. Fix: reconcile or document the calibration.
Positive regression: a freezing pass matches the exported constant. Negative regression: warm wear
stays 0.5.

### RT1-03 (Medium) - no 6-exposure/year cap on cold soak

`src/farmbench/engine/machinery-system.ts#applyMachineColdExposure` (2606-2700) counts exposures
and only discounts later ones (`max(0.1, 1/(1+count*0.25))`); the brief's cap of six charged
exposures per year is not enforced. Fix: cap at 6/year or document the decay as the bound.
Positive regression: the 7th exposure posts nothing. Negative regression: the first six post up
to 8% each.

## Notes

At 14 L/h a full 250 L tank is ~17.9 h, minus the 5 L reserve. Mud adds 15% burn, frost 5%,
forced work 10% (`terrainFuelUplift` 244-274).
