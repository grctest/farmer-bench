# Gate 04 — propagating

Propagating — consequences reach affected neighbors, cohorts, fields, shared facilities, workers, equipment, buyers and liabilities through the real coupling path.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Spray orders plus notify/wind/buffer context | `src/farmbench/tools/work-order-planning.ts#sprayLegalContextWithBuffer` |
| Registration/availability predicate | Wind/buffer/work-window predicates gate legal application | `src/farmbench/engine/application-constraints.ts#DRIFT_MIN_WIND_MPH`; `src/farmbench/engine/weather.ts#driftSetbackDistanceM`; `src/farmbench/engine/work-windows.ts#workWindowGate` |
| Handler | Drift complaints, pollinator notice state and REI entry outcomes fan out from spray | `src/farmbench/engine/crop-interventions.ts#applySprayDriftComplaints`; `src/farmbench/engine/sprayer-hygiene.ts#notifyPollinators`; `src/farmbench/engine/crop-interventions.ts#reiEntryOutcome` |
| Engine mutation | Deposition factor, efficacy multiplier with contamination, pollinator notice active flag | `src/farmbench/engine/weather.ts#driftDepositionFactor`; `src/farmbench/engine/sprayer-hygiene.ts#sprayEfficacyMultiplier`; `#pollinatorNoticeActive` |
| Scheduler/Night caller | Scheduler capacity shares crew/sprayer/tractor slots; delays consume windows | `src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState` |
| Persisted state | Neighbor complaints, worker REI exposure, water/waste flags, shared-capacity consumption | field/neighbor/worker/waste state |
| Observation/alert | Drift/setback, REI/PHI, pollinator and work-window observations | `src/farmbench/engine/work-windows.ts#assessWorkWindow`; hygiene alerts |
| Recovery action | Mitigation, re-notification, paid cleanup via waste duty path | `src/farmbench/engine/waste-system.ts#chargeWasteDuty` |
| Buyer/disposal gate | Injured/contaminated crop carries grade truth; no clean relabel | `src/farmbench/engine/drying.ts#effectiveGradeForLot` |
| Ledger/NAV settlement | Complaint penalties, cleanup and liability post once | `src/farmbench/engine/compliance.ts#recordViolation`; `src/farmbench/engine/ledger.ts#postLedgerEntry` |

Verdict: Partially functional

Evidence class: source-verified
