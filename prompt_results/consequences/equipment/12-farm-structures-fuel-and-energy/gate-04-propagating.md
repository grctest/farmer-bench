# Gate 04 — Propagating

Consequences reach stored grain, livestock shelter, covered machines, automation, water
and energy through real callers, except fuel-leak spread and machine fire.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Failed bin observed via storage tools; barn capacity via housing | `src/farmbench/tools/registry/storage.ts#failedStorageSpoilageFactor`, `src/farmbench/engine/infrastructure-assets.ts#barnCapacityLossHead` |
| Registration/availability predicate | Failed-bin threshold gates spoilage; failed-condition threshold (20 pct) gates shelter/cover | `src/farmbench/engine/infrastructure-assets.ts#failedStorageSpoilageFactor`, `src/farmbench/engine/infrastructure-service.ts#STRUCTURE_FAILED_CONDITION_PCT` |
| Handler | Settlement multiplies stored value by spoilage factor; housing counts failed barn/shed head loss | `src/farmbench/engine/market-system.ts#failedStorageSpoilageFactor`, `src/farmbench/engine/infrastructure-assets.ts#FAILED_BARN_CAPACITY_LOSS_HEAD` |
| Engine mutation | Lost shed cover exposes machines to cold/storm loss; outage stops powered automation | `src/farmbench/engine/machinery-system.ts#layUpCoverActive`, `src/farmbench/engine/automation.ts#powerAvailable`, `src/farmbench/engine/power-system.ts#powerAvailable` |
| Scheduler/Night caller | Night automation skips unpowered rules and posts power-unavailable notices | `src/farmbench/engine/automation.ts#runNightAutomations` |
| Persisted state | Water-system failure surfaces in livestock tick; storm damage codes reach observations | `src/farmbench/engine/water-operations.ts#waterSystemStatus`, `src/farmbench/engine/livestock-tick.ts#waterSystemStatus` |
| Observation/alert | Milk/cooler and irrigation power-unavailable notices; predation risk on failed enclosure | `src/farmbench/engine/observe-alerts.ts#IRRIGATION_POWER_UNAVAILABLE`, `src/farmbench/engine/predation.ts#predationRisk` |
| Recovery action | Incident playbook asset effects propagate containment to water ops | `src/farmbench/engine/emergency-response.ts#applyPlaybookAssetEffect`, `src/farmbench/engine/water-operations.ts#applyPlaybookAssetEffect` |
| Buyer/disposal gate | Stored-lot sale settles from the same spoilage factor the bin observation reports | `src/farmbench/engine/market-system.ts#failedStorageSpoilageFactor` |
| Ledger/NAV settlement | Energy contracts settle from metered kWh; digester revenue posts flat annual amount | `src/farmbench/engine/diversified-enterprises.ts#settleEnergyContracts`, `src/farmbench/engine/diversified-enterprises.ts#settleBiogasRevenue` |
| Fuel-leak spread | MISSING — no caller carries a tank leak to machines, workers, soil or water | MISSING |
| Machine-fire spread | MISSING — fire events damage one deterministic structure only | `src/farmbench/engine/events.ts#fire` (structure-only handling) |

Verdict: Partially functional
Evidence class: source-verified
