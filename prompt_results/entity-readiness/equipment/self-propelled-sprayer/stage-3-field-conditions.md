# Stage 3 — Field conditions — Self-propelled sprayer

Gate classification: **Fully functional**.

## Evidence matrix

| Claim (label) | Source |
|---|---|
| source-verified: wear formula and 5-point cap | `engine/machinery.ts#applyMachineWear:232-255` |
| source-verified: mud/frost/forced multipliers and wind consideration | `engine/machinery.ts#weatherWearMultiplier:152` |
| source-verified: grounding below 40 | `engine/machinery.ts#machineGrounded:578`, `#GROUNDED_CONDITION:509` |
| source-verified: 12 L/h against 400 L tank | `catalog/data/equipment.json`; `engine/machinery.ts#machineFuelBurnL:1280` |

## Trace

`applyMachineWear` derives wear from persisted weather (mud ×2.5, frost ×1.6, forced ×1.5; cold-season factor 2 vs 0.5), caps at 5 points, and recomputes resale. Trafficability/grounding refuses impossible work; wind contributes drift conditions at the spray gate. `machineFuelBurnL` debits 12 L/h against the 400 L tank. Night notices publish wear/reserve/grounding with actionable enabling tools. Evidence class: **source-verified**; no dispatcher probe.
