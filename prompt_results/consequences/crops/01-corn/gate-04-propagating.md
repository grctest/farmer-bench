# Gate 4 — Propagating (corn)

A corn failure reaches neighbouring fields, rotation crops, shared machines/crew, bins, buyers and liabilities through real callers, not just prose coupling.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | A single plant/spray/till order names one field but consumes shared machine, operator and input capacity; observation tools read neighbours and field history. | `src/farmbench/tools/registry.ts#exportToolSchemas`, `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries` |
| Registration/availability predicate | `availableToolsForState` derives capacity from fleet/payroll state via `capacityResourcesForState`, so shared crew/machines are a real constraint. | `src/farmbench/tools/registry.ts#availableToolsForState`, `src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState` |
| Handler | `applyCropWorkOrderCompletion` writes to the target field; `applyFieldOperationCompletion` and spray handlers write residue/seedbank/pressure; neighbour pressure is derived at observation. | `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion`, `src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion` |
| Engine mutation | `rotationPathogenPressure` reads field history and multiplies the next crop's quality factor (`factor *= 1 - 0.08 * pressure`); `continuousCornYieldFactor` penalizes repeated corn; `advanceWeedSeedbank` and drift complaints reach downwind neighbours. | `src/farmbench/engine/crop-quality.ts#rotationPathogenPressure`, `src/farmbench/engine/yield.ts#continuousCornYieldFactor`, `src/farmbench/engine/soil.ts#advanceWeedSeedbank`, `src/farmbench/engine/crop-interventions.ts#applySprayDriftComplaints` |
| Scheduler/Night caller | `createAgronomySystem` advances seedbank/pest pressure across all fields each tick; `refinedRotationQualityFactor` is consumed at harvest/settlement. | `src/farmbench/engine/agronomy.ts#createAgronomySystem`, `src/farmbench/engine/crop-quality.ts#refinedRotationQualityFactor` |
| Persisted state | Field history, `weedSeedbank`, `infectionPressure`, machine condition/`outOfService`, bin contents and receivables survive the tick. | `src/farmbench/engine/soil.ts#advanceWeedSeedbank`, `src/farmbench/engine/pests.ts#advancePestPressure` |
| Observation/alert | `buildObservation` publishes neighbour-sensitive and spray-drift alerts; `pestObservationAlerts` carries pressure warnings. | `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/engine/pests.ts#pestObservationAlerts` |
| Recovery action | A labelled corrective spray, mechanical weeding and rotation away from corn are paid actions that change the shared pressure state. | `src/farmbench/engine/crop-operations.ts#applySprayWorkOrder`, `src/farmbench/engine/application-constraints.ts#mechanicalSeedbankAfter` |
| Buyer/disposal gate | A shared bin mixes lots; `binMixingSpoilageShare` and `effectiveGradeForLot` apply the same gate to mixed output; elevators rank buyers by standing. | `src/farmbench/engine/storage-logistics.ts#binMixingSpoilageShare`, `src/farmbench/engine/drying.ts#effectiveGradeForLot` |
| Ledger/NAV settlement | Drift/damage complaints, custom crew and freight post once through `postLedgerEntry`; NAV sums field, inventory and liability buckets. | `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/scoring.ts#computeNav` |

Coupling verdicts: rotation pathogen and continuous-corn penalties have live quality/yield callers; seedbank and pest pressure are nightly writers; shared-capacity coupling is real through scheduler capacity. The neighbour drift path is gated by wind/exposure in `applySprayDriftComplaints`. No coupling path was found that is purely advisory among the claimed corn vectors.

Verdict: Fully functional
Evidence class: source-verified
