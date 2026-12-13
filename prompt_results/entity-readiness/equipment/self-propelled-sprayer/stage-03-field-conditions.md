# Stage 3 - Best and worst field conditions

Verdict: **Partially functional** (SP-02, SP-03).

## Claim under test

Wear is `min(5, hours x wearFactor x 0.1 x weatherMultiplier)` with cold wear 2 vs warm 0.5; mud >= 0.85
is x2.5, frozen below 2 C x1.6, forced x1.5; high wind creates drift; grounding stops work; fuel
debits 12 L/h from 400 L.

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| Wear formula | `src/farmbench/engine/machinery.ts#applyMachineWear` (301-341) | source-verified |
| Weather multipliers | `#weatherWearMultiplier` (218-242); constants 198-214 | source-verified |
| Cold wear factor | `src/farmbench/engine/machinery-system.ts` 454-455 (`freezing ? COLD_WEAR_MULTIPLIER : 0.5`); `COLD_WEAR_MULTIPLIER` = 4 (`machinery.ts` 206) | source-verified |
| Grounding | `#machineGrounded` (758-761), `#GROUNDED_CONDITION` (689) | source-verified |
| 12 L/h from catalog | `machinery-system.ts#fuelRateLPerHour` (775-794); catalog row; `#machineFuelBurnL` (1621-1652) | source-verified |
| 400 L tank | catalog `fuel_capacity_l: 400`; `buy_machine` `catalogFuelStamp` | source-verified |
| High wind drift gate | `src/farmbench/engine/application-constraints.ts#sprayDriftDecision` (43-70); consumed at `src/farmbench/tools/registry/field-work.ts` 391-410 | source-verified |
| 5 L reserve | `#FUEL_TANK_RESERVE_L` (1461), `#fuelBurnAgainstReserve` (1562-1587) | source-verified |

## Findings

### SP-02 (Low) - cold wear factor 4, not the brief's 2
`COLD_WEAR_MULTIPLIER` = 4 (`machinery.ts` 206) vs 0.5 warm. Fix: reconcile/document.
Positive regression: freezing pass matches the constant. Negative regression: warm wear stays 0.5.

### SP-03 (Medium) - no 6-exposure/year cap on cold soak
`machinery-system.ts#applyMachineColdExposure` (2606-2700) only discounts later exposures; the
brief's cap is not enforced. Fix: cap or document. Positive regression: the 7th exposure posts
nothing. Negative regression: the first six post up to 8% each.

## Notes

Full 400 L tank at 12 L/h is ~33.3 h. Mud adds 15% burn, frost 5%, forced work 10%. A high-wind
spray is refused at the drift gate before any chemical is consumed, which is the correct
fail-safe.
