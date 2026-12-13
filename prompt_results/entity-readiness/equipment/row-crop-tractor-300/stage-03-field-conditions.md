# Stage 3 - Best and worst field conditions

Verdict: **Partially functional** (RT3-02, RT3-03).

## Claim under test

Wear is `min(5, hours x wearFactor x 0.1 x weatherMultiplier)` with cold wear 2 vs warm 0.5; mud >= 0.85
water is x2.5, frozen below 2 C x1.6, forced x1.5; grounding stops work; fuel debits 26 L/h from 500 L.

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| Wear formula | `src/farmbench/engine/machinery.ts#applyMachineWear` (301-341) | source-verified |
| Weather multipliers | `#weatherWearMultiplier` (218-242); constants 198-214 | source-verified |
| Cold wear factor | `src/farmbench/engine/machinery-system.ts` 454-455 (`freezing ? COLD_WEAR_MULTIPLIER : 0.5`); `COLD_WEAR_MULTIPLIER` = 4 (`machinery.ts` 206) | source-verified |
| Grounded below 40 | `#machineGrounded` (758-761), `#GROUNDED_CONDITION` (689) | source-verified |
| 26 L/h from catalog | `machinery-system.ts#fuelRateLPerHour` (775-794); catalog row; `#machineFuelBurnL` (1621-1652) | source-verified |
| 500 L tank | catalog `fuel_capacity_l: 500`; `buy_machine` `catalogFuelStamp` | source-verified |
| 5 L reserve | `#FUEL_TANK_RESERVE_L` (1461), `#fuelBurnAgainstReserve` (1562-1587) | source-verified |

## Findings

### RT3-02 (Low) - cold wear factor 4, not the brief's 2
`COLD_WEAR_MULTIPLIER` = 4 (`machinery.ts` 206); the brief says 2. Fix: reconcile/document.
Positive regression: freezing pass matches the constant. Negative regression: warm wear stays 0.5.

### RT3-03 (Medium) - no 6-exposure/year cap on cold soak
`machinery-system.ts#applyMachineColdExposure` (2606-2700) only discounts later exposures; the
brief's six-per-year cap is not enforced. Fix: cap or document. Positive regression: the 7th
exposure posts nothing. Negative regression: the first six post up to 8% each.

## Notes

At 26 L/h a full tank is ~19.2 h; mud adds 15% burn, frost 5%, forced 10%.
