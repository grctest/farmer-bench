# Stage 3 — Field conditions — Combine (class 9)

Gate classification: **Fully functional**.

## Evidence matrix

| Claim (label) | Source |
|---|---|
| source-verified: wear formula and 5-point cap | `engine/machinery.ts#applyMachineWear:232-255` |
| source-verified: mud/frost/forced multipliers, cold factor 2 vs 0.5 | `engine/machinery.ts#weatherWearMultiplier:152` |
| source-verified: grounding below 40 | `engine/machinery.ts#machineGrounded:578`, `#GROUNDED_CONDITION:509` |
| source-verified: 45 L/h against 700 L tank; rock damage 25,000¢ + 2 days | `catalog/data/equipment.json`; `engine/machinery.ts#machineFuelBurnL:1280`; `engine/harvest.ts#rockIngestionOutcome:410`, `#ROCK_INGESTION_DAMAGE_CENTS:394`, `#ROCK_INGESTION_DOWNTIME_DAYS:397` |

## Trace

`applyMachineWear` derives wear from persisted weather, caps at 5 points and recomputes resale. Trafficability/grounding refuses impossible work; `rockIngestionOutcome` charges 25,000¢ damage plus two downtime days without a rock trap. `machineFuelBurnL` debits 45 L/h against the 700 L tank. Night notices publish wear/reserve/grounding with actionable enabling tools. Evidence class: **source-verified**; no dispatcher probe.
