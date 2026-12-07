# Gate 1 — Triggerable and reachable

**Verdict: Pass (source-verified).**

| Field | Evidence |
|---|---|
| Public tool / schema | `inspect_infrastructure_asset`, `repair_infrastructure_asset`, `buy_automation`, `service_automation`, `buy_sensor`, `recalibrate_sensor`, `report_grid_outage`, `get_power_status`, `manage_predation`, `manage_water_ops`, energy build tools |
| Registration / availability | `infrastructureToolEntries` (`tools/registry/infrastructure.ts:113`), `advancedSystemsToolEntries`, `greenhouseToolEntries`, `waterOpsToolEntries` |
| Handler | `inspectInfrastructureAsset` (`infrastructure-assets.ts:876`), `repairInfrastructureAsset` (`:964`), `advanceInfrastructureNight` (`:3093`) |
| Engine mutation | asset condition/failed, field derates, predation state, power state, sensor drift |
| Scheduler / Night caller | `runNightAutomations` (`automation.ts:492`) → `advanceInfrastructureNight` (`:501`) |
| Persisted state | `infrastructure.assets`, field factors, `power`, `sensors`, herd `predation` |
| Observation / alert | `INFRASTRUCTURE_FAILED_<KIND>`, `automationAssetConditionAlerts`, `lowGeneratorReserveAlert`, `waterOpsAlerts`, `predationAlerts` |
| Recovery action | repair/service/replace/clear outlet |
| Buyer / disposal gate | NAV by condition; shared lot gate |
| Ledger / NAV | repairs/maintenance/energy |
| Exact source symbol | `advanceInfrastructureNight`, `infrastructureFieldGate` |
| Evidence class | source-verified |

All listed kinds have a public inspection/repair path and a Night failure caller. The predation-failure link is the exception (F14-1).
