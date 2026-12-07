# Gate 1 — Triggerable and reachable

**Verdict: Pass (source-verified).**

| Field | Evidence |
|---|---|
| Public tool / schema | `repair_structure`, `build_structure`, `sell_structure`, `schedule_fuel_delivery`, `refuel_generator`, `report_grid_outage`, `get_power_status`, flood protection, greenhouse tools, incident response |
| Registration / availability | `structuresToolEntries` (`tools/registry/structures.ts:133`), `repairStructureToolEntries` (`machinery-repair.ts:558`), `greenhouseToolEntries` (`tools/registry/greenhouse.ts:40`), `emergencyResponseToolEntries` |
| Handler | `repair_structure` → `applyStructureConditionWrite`; `sell_structure` → `auctionSettlement`; `manage_water_ops`-adjacent fuel delivery |
| Engine mutation | `applyStructureWeatherDamage` (`infrastructure-assets.ts:1233`), `applyFloodAssetExposure` (`:1641`), `applyYardTankLeak` (`machinery-system.ts:2130`), `advancePowerNight` (`power-system.ts:342`) |
| Scheduler / Night caller | event engine (`events.ts:1183,1211`), Night machinery/power ticks |
| Persisted state | `StructureState`, `infrastructure.assets`, fuel lot, `power`, `protectedStructures` |
| Observation / alert | `STRUCTURE_STORM_DAMAGE`, `FUEL_TANK_LEAK`, `lowGeneratorReserveAlert`, `waterSystemStatus` |
| Recovery action | `repair_structure`, `repair_infrastructure_asset`, `refuel_generator`, incident response, `protectAssetsFromFlood` |
| Buyer / disposal gate | `sell_structure`; `fuelLotExitGate` |
| Ledger / NAV | `postLedgerEntry`; `computeNav` |
| Exact source symbol | `applyStructureWeatherDamage`, `advancePowerNight` |
| Evidence class | source-verified |

Every decay, storm, flood, leak, outage and repair-delay case has a public or Night entry point. Decay is driven by `finance/structure-wear-night.ts:27` `applyStructureConditionWrite`.
