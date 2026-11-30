# Gate 01 — Triggerable and reachable

Every decay, storm, flood, leak, contamination, outage and repair-delay case is
reachable through public tools except dedicated fuel-leak and contaminated-fuel triggers.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | `repair_structure`, `protect_flood_assets`, `manage_greenhouse`, `report_outage`, incident and energy tools registered | `src/farmbench/tools/registry/structures.ts#structuresToolEntries`, `src/farmbench/tools/registry/infrastructure.ts#infrastructureToolEntries`, `src/farmbench/tools/registry/greenhouse.ts#greenhouseToolEntries`, `src/farmbench/tools/registry/operations.ts#reportGridOutage` |
| Registration/availability predicate | Order-sorted registry entries with phase and domain guards | `src/farmbench/tools/registry.ts#TOOL_REGISTRY` |
| Handler | Single dispatch choke point with idempotency key | `src/farmbench/runner/dispatcher.ts#invokeTool` (per `lat.md/navigation.md`) |
| Engine mutation | Storm, flood, incident and outage writers | `src/farmbench/engine/infrastructure-assets.ts#applyStructureWeatherDamage`, `src/farmbench/engine/emergency-response.ts#openIncident`, `src/farmbench/engine/power-system.ts#reportGridOutage` |
| Scheduler/Night caller | Storm/flood application in event pass; power/greenhouse/incident Night passes | `src/farmbench/engine/events.ts#applyStructureWeatherDamage`, `src/farmbench/engine/automation.ts#advancePowerNight`, `src/farmbench/engine/greenhouse-climate.ts#advanceGreenhouseNight`, `src/farmbench/engine/labor-system.ts#advanceIncidentsNight` |
| Persisted state | Structures, infrastructure assets, incidents, power outage counters | `src/farmbench/engine/scenario.ts#buildStartingState`, `src/farmbench/engine/infrastructure-assets.ts#InfrastructureAssetState`, `src/farmbench/engine/power-system.ts#MAX_OUTAGE_DAYS` |
| Observation/alert | Storm, outage and incident notices published | `src/farmbench/engine/infrastructure-assets.ts#STRUCTURE_STORM_DAMAGE`, `src/farmbench/engine/power-system.ts#lowGeneratorReserveAlert` |
| Recovery action | Repair, sandbag protection, generator refuel, incident actions | `src/farmbench/tools/registry/machinery-repair.ts#repairStructureToolEntries`, `src/farmbench/tools/registry/infrastructure.ts#protect_flood_assets`, `src/farmbench/tools/registry/infrastructure.ts#refuel_generator` |
| Buyer/disposal gate | Resale at condition; spoiled-lot downgrade at settlement | `src/farmbench/engine/machinery.ts#resaleValueAtCondition`, `src/farmbench/engine/infrastructure-assets.ts#failedStorageSpoilageFactor` |
| Ledger/NAV settlement | Single-post ledger and NAV scoring | `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/scoring.ts#computeNav` |
| Dedicated fuel-leak trigger | MISSING — no tank-leak tool or event consumes `fuel_tank` condition into reserve loss | MISSING — generic `chemical_spill` playbook only (`src/farmbench/engine/emergency-response.ts#INCIDENT_PLAYBOOKS`) |
| Contaminated-fuel trigger | MISSING — no fuel grade/contamination input, stamp or gate located | MISSING — `winterDiesel` flag is the only grade seam (`src/farmbench/engine/machinery-system.ts`) |

Verdict: Partially functional
Evidence class: source-verified (gap rows: source-verified absence after directory-level search)
