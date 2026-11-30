# Gate 02 — Immediate and stateful

The first material effect changes persisted asset condition, failed stamps, drainage, trafficability, safety, water, power, automation, sensor or liability state.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Condition | Infra condition writer | src/farmbench/engine/infrastructure-assets.ts#repairInfrastructureAsset |
| Failed kinds | Failed-kind set | src/farmbench/engine/infrastructure-assets.ts#failedInfrastructureKinds |
| Field gate | Trafficability gate state | src/farmbench/engine/infrastructure-service.ts#infrastructureFieldGate |
| Drainage | Blocked/outlet state | src/farmbench/engine/water-operations.ts#setDrainageBlocked |
| Retention | Controlled retention | src/farmbench/engine/water-operations.ts#controlledDrainageRetention |
| Predation | Risk + event records | src/farmbench/engine/predation.ts#predationRisk |
| Power | Outage state | src/farmbench/engine/power-system.ts#advancePowerNight |
| Automation effect | Night effect writer | src/farmbench/engine/automation-effects.ts#applyAutomationEffect |
| Sensor noise | Noise multiplier state | src/farmbench/engine/info-sensors.ts#sensorNoiseMultiplier |
| Energy meter | kWh metering | src/farmbench/engine/diversified-enterprises.ts#energyKwhForDay |

Verdict: Pass — first effects are persisted mutations.

Evidence class: source-verified
