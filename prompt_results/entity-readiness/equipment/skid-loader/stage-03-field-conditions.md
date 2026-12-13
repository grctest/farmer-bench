# Stage 3 - Best and worst field conditions (trafficability, mud, frost, wear, fuel)

**Verdict: Fully functional** (source-verified; one Low documentation drift).

## Required trace

| Element | Exact source symbol | Evidence |
|---|---|---|
| Wear `min(5, hours x wearFactor x 0.1 x weatherMultiplier x (1 + overload))` | `src/farmbench/engine/machinery.ts#applyMachineWear` | source-verified |
| Mud x2.5 (water >= 0.85), frozen x1.6 (< 2 C), forced x1.5 | `#weatherWearMultiplier` | source-verified |
| Cold wear factor (source: 4) vs warm 0.5 | `src/farmbench/engine/machinery-system.ts` (`freezing ? COLD_WEAR_MULTIPLIER : 0.5`); `#COLD_WEAR_MULTIPLIER` | source-verified |
| Grounding | `#machineGrounded`, `#GROUNDED_CONDITION` (40) | source-verified |
| Fuel 5 L/h against the tank, reserve floor | `#machineFuelBurnL`; `#fuelBurnAgainstReserve`; `#FUEL_TANK_RESERVE_L` | source-verified |
| Overload wear uplift | `src/farmbench/engine/application-constraints.ts#loaderOverloadWearUpliftPct` | source-verified |

## Notes

- Best case: dry, trafficable site, warm factor 0.5, 5 L/h. Worst: saturated and/or frozen ground with factor 4 and a forced untrafficable approach; the 5-point per-order wear cap bounds one pass.
- **SKL-F02 (Low)**: the prompt says cold factor 2; source exports 4. Documentation drift only.
- No weather scenario was probed at runtime.
