# Stage 3 — Field conditions — Row-crop tractor (300 hp)

Gate classification: **Fully functional**.

## Evidence matrix

| Claim (label) | Source |
|---|---|
| source-verified: wear formula and 5-point cap | `engine/machinery.ts#applyMachineWear:232-255` |
| source-verified: mud/frost/forced multipliers, cold factor 2 vs 0.5 | `engine/machinery.ts#weatherWearMultiplier:152` |
| source-verified: grounding below 40 | `engine/machinery.ts#machineGrounded:578`, `#GROUNDED_CONDITION:509` |
| source-verified: 26 L/h against 500 L tank | `catalog/data/equipment.json`; `engine/machinery.ts#machineFuelBurnL:1280` |

## Trace

`applyMachineWear` derives wear from persisted weather and `wearFactor`, caps at 5 points, and recomputes resale from the stable basis. Trafficability/grounding refuses impossible work before hours are consumed; `machineFuelBurnL` debits 26 L/h against the 500 L tank. Night publishes wear, reserve and grounded notices with actionable enabling tools. No free work on a grounded or empty machine. Evidence class: **source-verified**; no dispatcher probe.
