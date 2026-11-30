# Gate 02 — Immediate and stateful

The first material effect persists structure, asset, fuel, power, shelter or liability state rather than advisory text.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Condition write | Persisted condition mutation | src/farmbench/engine/infrastructure-assets.ts#applyStructureConditionWrite |
| Storm stamp | Per-event idempotency stamp persisted | src/farmbench/engine/infrastructure-assets.ts#STRUCTURE_DAMAGE_EVENT_IDS |
| Bin spoilage | Stored-lot quantity/grade mutation | src/farmbench/engine/infrastructure-assets.ts#failedStorageSpoilageFactor |
| Reserve draw | Yard diesel lot quantity reduced | src/farmbench/engine/machinery.ts#applyFuelTankLeakReserve |
| Leak litres | Condition-to-litres function | src/farmbench/engine/machinery.ts#fuelTankLeakLitres |
| Barn capacity | Head-loss number persisted | src/farmbench/engine/infrastructure-assets.ts#barnCapacityLossHead |
| Power state | Outage state persisted | src/farmbench/engine/power-system.ts#advancePowerNight |
| Water status | Failed pump ids mirrored | src/farmbench/engine/water-operations.ts#waterSystemStatus |
| Incident state | Incident record opened | src/farmbench/engine/emergency-response.ts#openIncident |
| Protected yield | Yield factor state change | src/farmbench/engine/protected-cultivation.ts#protectedYieldFactor |

Verdict: Pass — first effects are persisted mutations, not notices.

Evidence class: source-verified
