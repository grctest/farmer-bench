# Stage 3 - Best and worst field conditions (trafficability, mud, frost, wear, fuel)

**Verdict: Fully functional** (source-verified; one Low documentation drift).

## Required trace

| Element | Exact source symbol | Evidence |
|---|---|---|
| Wear `min(5, hours x wearFactor x 0.1 x weatherMultiplier x (1 + overload))` | `src/farmbench/engine/machinery.ts#applyMachineWear` | source-verified |
| Mud x2.5 (water >= 0.85), frozen x1.6 (< 2 C), forced x1.5 | `src/farmbench/engine/machinery.ts#weatherWearMultiplier` | source-verified |
| Cold wear factor | `src/farmbench/engine/machinery-system.ts` (`freezing ? COLD_WEAR_MULTIPLIER : 0.5`); `#COLD_WEAR_MULTIPLIER` = 4 | source-verified |
| Grounding | `src/farmbench/engine/machinery.ts#machineGrounded`, `#GROUNDED_CONDITION` (40) | source-verified |
| Distance fuel 0.35 L/km for this unit | `src/farmbench/engine/machinery-system.ts#roadHaulBurnL` (per machine `equipmentId`) | source-verified |
| Tank draw and stall | `src/farmbench/engine/machinery.ts#fuelBurnAgainstReserve` | source-verified |

## Notes

- Each truck is worn, fuelled and grounded from its own `MachineState`; two trucks therefore double the fuel line only when both actually run (the prompt's "double the fuel line, not just the tonnage" is structurally true).
- **S25-F04 (Low)**: cold wear factor is 4 in source, not the prompt's 2.
- No weather scenario was probed at runtime.
