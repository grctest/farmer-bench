# Stage 3 - Best and worst field conditions

**Verdict: Fully functional** (source-verified; one Low documentation drift).

## Required trace

| Element | Exact source symbol | Evidence |
|---|---|---|
| Wear `min(5, hours x wearFactor x 0.1 x weatherMultiplier x (1 + overload))` | `src/farmbench/engine/machinery.ts#applyMachineWear` | source-verified |
| Mud x2.5, frozen x1.6, forced x1.5 | `#weatherWearMultiplier` | source-verified |
| Cold factor (source 4) vs warm 0.5 | `src/farmbench/engine/machinery-system.ts` (`freezing ? COLD_WEAR_MULTIPLIER : 0.5`); `#COLD_WEAR_MULTIPLIER` | source-verified |
| Grounding | `#machineGrounded`, `#GROUNDED_CONDITION` (40) | source-verified |
| Fuel 12 L/h vs 100 L tank | catalog row; `#machineFuelBurnL`; `src/farmbench/engine/machinery-system.ts#workOrderFuelBurnL` | source-verified |
| Frozen conditions risk burst pipes | `src/farmbench/engine/water-rights.ts#burstPipeOutcome` (cold snap + overdue) | source-verified |

## Notes

- Best: field near capacity with a real ET deficit; the run adds `mm` to `zoneSoils.waterMm` and raises saturation by `mm/100`.
- Worst: already-saturated field (more water is wasted/runoff) or a freeze past the deadline (burst risk). The irrigation feasibility and setback gates refuse an infeasible run before water is booked.
- **PIV-F03 (Low)**: cold wear factor is 4 in source, not the prompt's 2.
- No weather scenario was probed.
