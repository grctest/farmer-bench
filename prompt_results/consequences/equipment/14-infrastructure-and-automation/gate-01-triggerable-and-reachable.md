# Gate 1 - Triggerable and reachable

| Trace field | Evidence |
|---|---|
| Public tool/action and schema | `register_infrastructure_asset`, `inspect_infrastructure_asset`, `repair_infrastructure_asset`, `get_infrastructure_status`, `get_drainage_status`, `repair_tile`, `manage_water_ops`, `buy_automation`, `service_automation`, `sell_automation`, `set_automation`, `buy_sensor`, `recalibrate_sensor`, `get_sensors`, `convert_field_to_energy`, `settle_energy_contracts`, `build_digester`, `settle_biogas_revenue`, `report_grid_outage`, `get_power_status`, `refuel_generator` |
| Registration/availability predicate | operations/infrastructure/automation/info/energy domains; per-entry availability predicates |
| Handler | `tools/registry/infrastructure.ts#infrastructureToolEntries`; `tools/registry/advanced-systems.ts#advancedSystemsToolEntries`; `tools/registry/diversification.ts#diversificationToolEntries`; `automation-assets.ts` |
| Engine mutation | `infrastructure-assets.ts#inspectInfrastructureAsset`, `#repairInfrastructureAsset`, `#advanceInfrastructureNight`; `automation.ts#runNightAutomations`; `automation-effects.ts#applyAutomationEffect`; `sensor-irrigation.ts#accrueSensorDrift`; `diversified-enterprises.ts#settleEnergyContracts`; `power-system.ts#reportGridOutage` |
| Scheduler/Night caller | Night passes: infrastructure, automation, sensors, power, energy settlement |
| Persisted state | asset condition/due/last-inspected/failed; automation install/condition/year stamp; sensor install/drift; power grid/outage/generator; energy meters/sites/decommission |
| Observation/alert | due/failed notices, `automationAssetConditionAlerts`, `lowGeneratorReserveAlert`, `waterOpsAlerts`, `predationAlerts` |
| Recovery action | inspect, repair, clear outlet, service automation, replace sensor, energy build/retire |
| Buyer/disposal gate | asset resale; dependent crop/livestock outlets |
| Ledger/NAV settlement | repair, annual maintenance, energy settlement, liabilities |
| Exact source symbol | `infrastructure-service.ts#infrastructureOverdueDays`; `automation-profiles.ts#AUTOMATION_ASSET_KINDS` |
| Evidence class | source-verified |

**Verdict: PASS.**
