# Gate 02 — Immediate and stateful

The first material effect of every covered omission changes persisted structure, asset,
storage, fuel, power, shelter or liability state.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Storm exposure applies without a tool call; repair/protect/refuel act on ids | `src/farmbench/engine/events.ts#applyStructureWeatherDamage`, `src/farmbench/tools/registry/machinery-repair.ts#repair_structure` |
| Registration/availability predicate | Event severity allow-list gates which events damage structures | `src/farmbench/engine/infrastructure-assets.ts#STRUCTURE_DAMAGE_EVENT_IDS` |
| Handler | Event pass writes condition and per-event stamps; incident open writes incident state | `src/farmbench/engine/infrastructure-assets.ts#applyStructureWeatherDamage`, `src/farmbench/engine/emergency-response.ts#openIncident` |
| Engine mutation | Condition write-down, storm/flood stamps, spoilage factor, reserve draw, outage counter | `src/farmbench/engine/machinery.ts#applyStructureConditionWrite`, `src/farmbench/engine/infrastructure-assets.ts#failedStorageSpoilageFactor`, `src/farmbench/engine/machinery.ts#fuelBurnAgainstReserve`, `src/farmbench/engine/power-system.ts#reportGridOutage` |
| Scheduler/Night caller | Night power, greenhouse and incident advances mutate state every night | `src/farmbench/engine/power-system.ts#advancePowerNight`, `src/farmbench/engine/greenhouse-climate.ts#advanceGreenhouseNight`, `src/farmbench/engine/emergency-response.ts#advanceIncidentsNight` |
| Persisted state | Structure condition 70/70/70/80/70/60 at opening; barn/shed capacity; diesel lot L-001 1,000 L | `src/farmbench/engine/scenario.ts#STRUCTURES` (barn 2,000 sq_ft 2,500,000c; shed 3,000 sq_ft 2,000,000c; hopper 1,000 bu 800,000c; tank 2,000 L 300,000c; water 1 farmstead 500,000c; fence 40 ac 400,000c) |
| Observation/alert | Storm-damage and outage observations read the same stamps | `src/farmbench/engine/infrastructure-assets.ts#STRUCTURE_STORM_DAMAGE`, `src/farmbench/engine/power-system.ts#powerAvailable` |
| Recovery action | Repair writes condition; refuel/delivery writes reserve; generator service restores backup | `src/farmbench/engine/machinery.ts#repairMachine`, `src/farmbench/tools/registry/machinery-logistics.ts#refuelToolEntry`, `src/farmbench/tools/registry/infrastructure.ts#refuel_generator` |
| Buyer/disposal gate | Spoiled lots downgraded from failed-bin factor; structures resold at condition | `src/farmbench/engine/market-system.ts#failedStorageSpoilageFactor`, `src/farmbench/engine/machinery.ts#resaleValueAtCondition` |
| Ledger/NAV settlement | Repair, protection, delivery and incident costs post once to ledger/NAV | `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/scoring.ts#scoreFarmRun` |

Verdict: Fully functional
Evidence class: source-verified
