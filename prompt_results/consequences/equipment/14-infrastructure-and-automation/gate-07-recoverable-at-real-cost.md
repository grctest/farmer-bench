# Gate 07 — Recoverable at real cost

Inspection, repair, clearing, service, replacement and decommission are reachable,
bounded and charged once, except sensor recalibration which does not exist.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | `repair_infrastructure_asset`, `repair_tile`, `protect_flood_assets`, `service_automation`, `buy_sensor`, `retire_enterprise` | `src/farmbench/tools/registry/infrastructure.ts#repair_infrastructure_asset`, `src/farmbench/tools/registry/operations.ts#service_automation` |
| Registration/availability predicate | Repair basis published per asset; construct restores a fixed +10 pct | `src/farmbench/engine/infrastructure-assets.ts#CONSTRUCT_CONDITION_GAIN_PCT`, `src/farmbench/engine/scenario.ts` (15 pct of 1,000 bu anchor for bin/silo) |
| Handler | Service charges annual maintenance once per year; repair writes condition once | `src/farmbench/engine/automation-assets.ts#chargeAutomationAnnualMaintenance`, `#serviceAutomationAsset` |
| Engine mutation | Bounded condition writes; duplicate-construct protection via work-order stamp | `src/farmbench/engine/infrastructure-assets.ts#applyInfrastructureConstruction`, `#lastConstructWorkOrderId` |
| Scheduler/Night caller | Tile-drainage repair and drainage maintenance run through Night/scheduler | `src/farmbench/engine/tile-drainage.ts` (via `repair_tile`), `src/farmbench/engine/automation.ts#runNightAutomations` |
| Persisted state | Inspection day/year, failure stamps and maintenance year persist | `src/farmbench/engine/infrastructure-assets.ts#InfrastructureAssetState` |
| Observation/alert | Automation worn/service alerts name the priced maintenance recovery | `src/farmbench/engine/automation-assets.ts#automationAssetConditionAlerts` |
| Recovery action | Outlet clearing, fence/gate repair, generator service, sensor replacement, energy retire with liability | `src/farmbench/engine/water-operations.ts#setDrainageOutlet`, `src/farmbench/engine/diversified-enterprises.ts#diversifiedDecommissionLiabilityCents` |
| Buyer/disposal gate | Retired energy sites net liability against proceeds (no free exit) | `src/farmbench/tools/registry/diversification.ts#retire_enterprise` |
| Ledger/NAV settlement | Each recovery posts once; second claims are priced no-ops | `src/farmbench/engine/ledger.ts#postLedgerEntry` |
| Sensor recalibration | MISSING — no recalibration tool or effect; only replace-via-purchase (duplicate guard exists) | `src/farmbench/engine/info-sensors.ts#duplicateActiveSensor` (guard only) |

Verdict: Partially functional
Evidence class: source-verified
