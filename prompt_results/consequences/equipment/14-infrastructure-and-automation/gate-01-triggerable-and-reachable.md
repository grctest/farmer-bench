# Gate 01 — Triggerable and reachable

Public infrastructure, automation, sensor, energy and Night paths reach every deferral, blockage, escape, outage, drift and failure case.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Add asset | Public add path | src/farmbench/engine/infrastructure-assets.ts#addInfrastructureAsset |
| Inspect | Inspect tool entry | src/farmbench/engine/infrastructure-assets.ts#inspectInfrastructureAsset |
| Repair | Repair tool entry | src/farmbench/engine/infrastructure-assets.ts#repairInfrastructureAsset |
| Block drainage | Set blocked outlet | src/farmbench/engine/water-operations.ts#setDrainageBlocked |
| Grid outage | Outage report path | src/farmbench/engine/power-system.ts#reportGridOutage |
| Automation buy/use | Buy + use asset | src/farmbench/engine/automation-assets.ts#buyAutomationAsset |
| Sensor install | Create installed sensor | src/farmbench/engine/info-sensors.ts#createInstalledSensor |
| Energy convert | Field-to-energy path | src/farmbench/engine/diversified-enterprises.ts#convertFieldToEnergy |
| Digester build | Build digester path | src/farmbench/engine/diversified-enterprises.ts#buildDigester |
| Night automation | Night runner | src/farmbench/engine/automation.ts#runNightAutomations |

Verdict: Pass — every deferral and failure class reaches a public or Night path.

Evidence class: source-verified
