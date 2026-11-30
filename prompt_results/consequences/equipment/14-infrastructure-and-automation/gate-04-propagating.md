# Gate 04 — Propagating

Real callers carry failure to fields, livestock, crops, water, power loads, automation rules, neighbors and shared capacity.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Field gate | Scheduler consumes gate | src/farmbench/engine/infrastructure-service.ts#infrastructureFieldGate |
| Service derate | Derates applied to fields | src/farmbench/engine/infrastructure-service.ts#fieldInfrastructureServiceFactor |
| Drainage factor | Drainage factor to fields | src/farmbench/engine/infrastructure-service.ts#drainageAssetServiceFactor |
| Predation | Escape/predation to herds | src/farmbench/engine/predation.ts#advancePredationNight |
| Hygiene | Barn hygiene check | src/farmbench/engine/predation.ts#checkBarnHygiene |
| Pump gate | Pump-dependent order gate | src/farmbench/engine/infrastructure-assets.ts#pumpDependentOrdersGate |
| Water status | Status to livestock tick | src/farmbench/engine/water-operations.ts#waterSystemStatus |
| Automation load | Load within backup | src/farmbench/engine/automation-assets.ts#automationLoadWithinBackup |
| Well capacity | Capacity to orders | src/farmbench/engine/water-rights.ts#wellCapacityMm |
| Off-farm scope | Spread explicitly farm_only | src/farmbench/engine/infrastructure-assets.ts#OFF_FARM_SPREAD_SCOPE |

Verdict: Partially functional — on-farm propagation is live; off-farm spread is explicitly out of scope (resolved F-14-05).

Evidence class: source-verified
