# Gate 07 — Recoverable at real cost

Inspection, repair, clearing, service, replacement and decommission are reachable, bounded and charged once without erasing history.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Inspect | Inspect writer | src/farmbench/engine/infrastructure-assets.ts#inspectInfrastructureAsset |
| Repair | Repair writer | src/farmbench/engine/infrastructure-assets.ts#repairInfrastructureAsset |
| Construct | Bounded construction | src/farmbench/engine/infrastructure-assets.ts#applyInfrastructureConstruction |
| Outlet | Outlet clearing | src/farmbench/engine/water-operations.ts#setDrainageOutlet |
| Automation service | Service writer | src/farmbench/engine/automation-assets.ts#serviceAutomationAsset |
| Annual maint | Maintenance charge | src/farmbench/engine/automation-assets.ts#chargeAutomationAnnualMaintenance |
| Sensor buy | Replace via buy_sensor | src/farmbench/engine/info-sensors.ts#createInstalledSensor |
| Energy retire | Decommission liability | src/farmbench/engine/diversified-enterprises.ts#settleEnergyContracts |
| Guardian | Predator control + guardian | src/farmbench/engine/predation.ts#assignGuardian |
| MISSING — recalibrate tool | No priced recalibrate action traced | MISSING — recalibrate caller/tool |

Verdict: Partially functional — all recovery except drift recalibration is live (F-14-12).

Evidence class: source-verified
