# Gate 3 — Progressive and bounded

Water deficit/excess, drought, freeze/burst, wear and debt worsen under explicit clamps and integer settlement.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action | Repeated missed windows compound drought severity | `src/farmbench/engine/water-rights.ts#droughtSeverityForState` |
| Registration/availability | Burst irrigation refused by gate code while active | `src/farmbench/engine/water-rights.ts#pipeBurstIrrigationGate` |
| Handler | Winterization completion bounded by deadline + cost | `src/farmbench/engine/water-rights.ts#applyWinteriseCompletion` |
| Engine mutation | Total burst repair cost bounded with window | `src/farmbench/engine/water-rights.ts#totalBurstRepairCostCents` |
| Scheduler/Night caller | Uniformity loss scales settlement via pivot factor | `src/farmbench/engine/water-rights.ts#pivotUniformityFactor` |
| Persisted state | Sensor moisture error bounded, not runaway | `src/farmbench/engine/sensor-irrigation.ts#moistureNoiseMultiplier` |
| Observation/alert | Variable-rate factor bounded per settlement | `src/farmbench/engine/variable-irrigation.ts#variableIrrigationFactor` |
| Recovery | Pivot service gain bounded and priced | `src/farmbench/engine/water-operations.ts#servicePivot` |
| Buyer/disposal | Overdue infrastructure days bound failure codes | `src/farmbench/engine/infrastructure-service.ts#infrastructureOverdueDays` |
| Ledger/NAV settlement | Integer-cent settlement with invariants, no reset | `src/farmbench/engine/state/invariants.ts#assertStateInvariants` |

MISSING — drift progression wiring: `src/farmbench/engine/sensor-irrigation.ts#accrueSensorDrift`
and `#recalibrateSensor` exist but no Night caller was verified, so drift accrual is
helper-only rather than progressive.

Verdict: Pass (core progression live; drift accrual helper-only, tracked as finding)
Evidence class: source-verified
