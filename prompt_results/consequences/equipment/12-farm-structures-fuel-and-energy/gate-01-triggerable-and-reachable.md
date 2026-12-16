# Gate 1 - Triggerable and reachable

| Trace field | Evidence |
|---|---|
| Public tool/action and schema | `repair_structure`, `sell_structure`, `build_structure`, `protect_assets_from_flood` (sandbag), `open_incident`/`respond_to_incident`, `schedule_fuel_delivery`, `refuel`, `refuel_generator`, `report_grid_outage`, `get_power_status`, `enable_greenhouse_climate`/`set_greenhouse_climate`, `convert_field_to_energy`, `settle_energy_contracts`, `build_digester`, `settle_biogas_revenue`, `retire_enterprise` |
| Registration/availability predicate | operations/machinery/structures/energy/greenhouse domains; availability predicates per entry |
| Handler | `tools/registry/machinery-repair.ts#repairStructureToolEntries`; `tools/registry/structures.ts#structuresToolEntries`; `tools/registry/greenhouse.ts`; `tools/registry/diversification.ts` |
| Engine mutation | `infrastructure-assets.ts#applyStructureWeatherDamage`, `#protectAssetsFromFlood`, `#applyFloodAssetExposure`; `machinery-system.ts#applyYardTankLeak`; `power-system.ts#advancePowerNight`; `greenhouse-climate.ts#advanceGreenhouseNight`; `diversified-enterprises.ts#settleEnergyContracts` |
| Scheduler/Night caller | finance structure-wear pass (`structuresWearNight`), machinery Night, power Night, greenhouse Night, diversification settlement |
| Persisted state | structure condition/resale/storm stamps/flood flags, fuel lot grade/contamination/quantity, power outage/reserve/automation pause, greenhouse humidity/energy, energy sites/meters/decommission liability |
| Observation/alert | `STRUCTURE_STORM_DAMAGE`, incident alerts, `lowGeneratorReserveAlert`, `waterSystemStatus`, `automationAssetConditionAlerts` |
| Recovery action | repair/rebuild, sandbag, cleanup, refuel, generator service, climate service |
| Buyer/disposal gate | structure sale (in-use/lien refusals), stored-product outlets |
| Ledger/NAV settlement | repair, cleanup, energy settlement, product sales |
| Exact source symbol | `infrastructure-assets.ts#applyStructureWeatherDamage` |
| Evidence class | source-verified |

**Verdict: PASS.**
