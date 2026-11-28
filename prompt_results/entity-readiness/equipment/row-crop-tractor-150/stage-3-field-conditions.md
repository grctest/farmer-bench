# Stage 3 — Field conditions — Row-crop tractor (150 hp)

Gate classification: **Fully functional**.

## Evidence matrix

| Claim (label) | Source |
|---|---|
| source-verified: wear `min(5, hours×wearFactor×0.1×weatherMultiplier)` | `engine/machinery.ts#applyMachineWear:232-255` |
| source-verified: mud ×2.5, frost ×1.6, forced ×1.5, cold factor 2 vs 0.5 | `engine/machinery.ts#weatherWearMultiplier:152` |
| source-verified: grounding below 40 | `engine/machinery.ts#machineGrounded:578`, `#GROUNDED_CONDITION:509` |
| source-verified: 14 L/h against 250 L tank | `catalog/data/equipment.json`; `engine/machinery.ts#machineFuelBurnL:1280` |

## Trace

Weather is read from persisted `DailyWeather`; `applyMachineWear` caps at 5 points and recomputes resale from the stable basis. A trafficability/grounding gate refuses work before hours are consumed, and `machineFuelBurnL` debits 14 L/h against the 250 L tank. Night publishes wear, reserve and grounded notices with `refuel`/`repair_machine` enabling tools. No free work completes on a grounded or empty machine. Evidence class: **source-verified**; no dispatcher probe.
