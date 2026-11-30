# Gate 04 — Propagating

Consequences reach fields, livestock, crops, water, power loads and automation rules
through real callers; neighbor/water-body and shared-crew spread was not traced.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Failed infrastructure blocks field work orders at schedule time | `src/farmbench/engine/infrastructure-assets.ts#infrastructureBlocksField` (scheduler call sites in `src/farmbench/engine/scheduler/index.ts`) |
| Registration/availability predicate | Field gate reads failed kinds per field | `src/farmbench/engine/infrastructure-service.ts#infrastructureFieldGate`, `#failedInfrastructureKinds` (via housing) |
| Handler | Drainage service factor derates field work; controlled retention gates flood effects | `src/farmbench/engine/infrastructure-service.ts#fieldInfrastructureServiceFactor`, `src/farmbench/engine/water-operations.ts#controlledDrainageRetention` |
| Engine mutation | Failed fence/gate raises predation risk; failed pump/irrigation controller stops water | `src/farmbench/engine/predation.ts#predationRisk`, `src/farmbench/engine/automation-effects.ts#applyAutomationEffect`, `#AUTO_IRRIGATION_UNIFORMITY_GAIN` |
| Scheduler/Night caller | Night predation, automation and power passes propagate to herds, rules and loads | `src/farmbench/engine/predation.ts#advancePredationNight`, `src/farmbench/engine/automation.ts#runNightAutomations` (`IRRIGATION_POWER_UNAVAILABLE` notices) |
| Persisted state | Escape incidents, predation events, barn hygiene and automation rule state | `src/farmbench/engine/predation.ts#registerPredation`, `src/farmbench/engine/emergency-response.ts#INCIDENT_PLAYBOOKS` (`animal_escape`) |
| Observation/alert | Guardian/control options surfaced; power-load views expose backup sizing | `src/farmbench/engine/predation.ts#assignGuardian`, `#installPredatorControl`, `src/farmbench/engine/power-system.ts#installedAutomationLoadKw` |
| Recovery action | Check/close breach (1,200c) and recover stock (2,200c) priced in playbook | `src/farmbench/engine/emergency-response.ts#INCIDENT_PLAYBOOKS` |
| Buyer/disposal gate | Sensor-informed advice carries published noise so bad-data decisions are visible | `src/farmbench/engine/sensor-irrigation.ts#sensorIrrigationAdvice`, `src/farmbench/engine/info-sensors.ts#publishedSensorNoiseMultiplier` |
| Ledger/NAV settlement | Predation losses, incident costs and energy revenue post to ledger/NAV | `src/farmbench/engine/scoring.ts#computeNav` |
| Neighbor/shared spread | MISSING — flood/escape spread to neighbors, water bodies or shared crew capacity not traced | MISSING |

Verdict: Partially functional
Evidence class: source-verified
