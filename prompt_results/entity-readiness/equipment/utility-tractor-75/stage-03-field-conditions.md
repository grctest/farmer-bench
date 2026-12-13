# Stage 3 - Best and worst field conditions

Verdict: **Partially functional** (UT-02, UT-03 documentation/mechanic drift).

## Claim under test

`applyMachineWear` computes `wearPoints = min(5, hours x wearFactor x 0.1 x
weatherWearMultiplier)` with cold-season wear factor 2 vs warm 0.5; `machineGrounded` /
`GROUNDED_CONDITION` stops impossible work; `machineFuelBurnL` debits 7 L/h against the 70 L tank.

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| Wear formula | `src/farmbench/engine/machinery.ts#applyMachineWear` (301-341): `baseWear = hours * wearFactor * 0.1`, `wearPoints = min(5, baseWear * weatherMultiplier * (1 + overloadUplift))` | source-verified |
| Mud multiplier 2.5 at water >= 0.85 | `#weatherWearMultiplier` (218-242); `MUD_WEAR_WATER_FRACTION` 0.85 (198), `MUD_WEAR_MULTIPLIER` 2.5 (202) | source-verified |
| Frozen multiplier 1.6 below 2 C | same; `FROZEN_WORK_TEMPERATURE_C` 2 (200), `FROZEN_WEAR_MULTIPLIER` 1.6 (204) | source-verified |
| Forced untrafficable 1.5 | same; `FORCED_WORK_WEAR_MULTIPLIER` 1.5 (212) | source-verified |
| Cold wear factor | `src/farmbench/engine/machinery-system.ts` 454-455: `freezing ? COLD_WEAR_MULTIPLIER : 0.5`; `COLD_WEAR_MULTIPLIER` = **4** (`machinery.ts` 206) | source-verified |
| Grounded below condition 40 | `#machineGrounded` (758-761), `#GROUNDED_CONDITION` (689) | source-verified |
| Fuel 7 L/h from catalog | `machinery-system.ts#fuelRateLPerHour` (775-794) returns catalog `fuel_l_per_hour` (7); `#machineFuelBurnL` (1621-1652) | source-verified |
| Tank draw keeps a 5 L reserve and can stall the order | `#fuelBurnAgainstReserve` (1562-1587); pause on dry at `machinery-system.ts` 590-600 | source-verified |
| 70 L tank | catalog `fuel_capacity_l: 70`; stamped onto the machine at purchase (`buy_machine` `catalogFuelStamp`) | source-verified |

## Findings

### UT-02 (Low) - cold-season wear factor is 4, not the 2 stated in the audit brief

`COLD_WEAR_MULTIPLIER` is 4 (`machinery.ts` 206) and `machinery-system.ts` 454-455 applies it
when freezing, versus 0.5 otherwise (an 8x cold/warm ratio). The brief says 2. `lat.md` does not
pin the number. Fix: reconcile the brief and the exported constant (or document 4 as calibrated).
Positive regression: a freezing-hour wear pass matches the documented constant. Negative
regression: warm-season wear stays at 0.5.

### UT-03 (Medium) - the brief's "at most 6 cold exposures a year" cap is not enforced

`src/farmbench/engine/machinery-system.ts#applyMachineColdExposure` (2606-2700) counts exposures
(`coldExposureCount + 1`) and only discounts later ones by `max(0.1, 1/(1+count*0.25))`; there is
no cap at 6. A machine left out all winter keeps losing condition on every freezing night. Fix:
cap charged exposures per year at 6 (or document the decay as the intended bound).
Positive regression: the 7th exposure posts no further condition loss. Negative regression: the
first six exposures still post the published 8%-max loss.

## Notes

Best case (dry, trafficable, warm) yields multiplier 1; worst case (mud + override) yields
2.5 x 1.5 = 3.75 before the cold wear factor. Fuel burn rises 15% in mud, 5% frozen, 10% forced
(`terrainFuelUplift` 244-274).
