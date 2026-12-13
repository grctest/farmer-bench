# Stage 3 - Best and worst field conditions (trafficability, mud, frost, wear, fuel)

**Verdict: Fully functional** (source-verified; one Low documentation drift).

## Required trace

| Element | Exact source symbol | Evidence |
|---|---|---|
| Wear formula `wearPoints = min(5, hours x wearFactor x 0.1 x weatherMultiplier x (1 + overload))` | `src/farmbench/engine/machinery.ts#applyMachineWear` | source-verified |
| Mud (water fraction >= 0.85) x2.5; frozen (< 2 C) x1.6; forced untrafficable x1.5 | `src/farmbench/engine/machinery.ts#weatherWearMultiplier` (constants `MUD_WEAR_MULTIPLIER`, `FROZEN_WEAR_MULTIPLIER`, `FORCED_WORK_WEAR_MULTIPLIER`) | source-verified |
| Cold-season vs warm wear factor | `src/farmbench/engine/machinery-system.ts` (`freezing ? COLD_WEAR_MULTIPLIER : 0.5`); `src/farmbench/engine/machinery.ts#COLD_WEAR_MULTIPLIER` = 4 | source-verified |
| Grounded machine stops work | `src/farmbench/engine/machinery.ts#machineGrounded`, `#GROUNDED_CONDITION` (40) | source-verified |
| Terrain fuel uplift | `src/farmbench/engine/machinery.ts#terrainFuelUplift` | source-verified |
| Fuel debited from distance at 0.35 L/km against the tank | `src/farmbench/engine/machinery-system.ts#roadHaulBurnL`, `#workOrderFuelBurnL`; `src/farmbench/engine/machinery.ts#fuelBurnAgainstReserve` | source-verified |

## Notes

- Best case: dry, firm route inside tank radius -> weather multiplier 1, warm wear factor 0.5.
- Worst case: saturated ground (x2.5) and/or frozen ground (x1.6), plus the cold-season factor 4; the wear cap of 5 points per order bounds a single pass.
- **T25-F04 (Low)**: the prompt's stage text says cold-season `wearFactor` 2; current source exports `COLD_WEAR_MULTIPLIER = 4`. The code is internally consistent (one exported authority); this is documentation drift, not a defect.
- No runtime weather scenario was probed.
