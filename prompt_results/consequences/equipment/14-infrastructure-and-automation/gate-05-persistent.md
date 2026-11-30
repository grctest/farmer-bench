# Gate 05 — Persistent

Condition, failure/overdue stamps, blockage, escape liability, drift, outage debt and damaged output survive documented boundaries.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Failed stamps | Failed-kind persistence | src/farmbench/engine/infrastructure-assets.ts#failedInfrastructureKinds |
| Overdue | Overdue days persist | src/farmbench/engine/infrastructure-service.ts#infrastructureOverdueDays |
| Drainage | Blocked state persists | src/farmbench/engine/water-operations.ts#setDrainageBlocked |
| Runoff stamps | Stamp shape persists | src/farmbench/engine/infrastructure-assets.ts#drainageRunoffStampsFor |
| Predation | Events persist (cap 24) | src/farmbench/engine/predation.ts#MAX_PREDATION_EVENTS |
| Drift value | Drift value 0..1 persists | src/farmbench/engine/sensor-irrigation.ts#accrueSensorDrift |
| Outage debt | Outage days persist | src/farmbench/engine/power-system.ts#MAX_OUTAGE_DAYS |
| NAV | Write-downs persist | src/farmbench/engine/scoring.ts#computeNav |
| Invariants | Replay guards | src/farmbench/engine/state/invariants.ts#assertStateInvariants |
| Energy | Settlement history persists | src/farmbench/engine/diversified-enterprises.ts#settleEnergyContracts |

Verdict: Pass for implemented state; runoff/drift caller wiring is tracked in F-14-11/F-14-12.

Evidence class: source-verified
