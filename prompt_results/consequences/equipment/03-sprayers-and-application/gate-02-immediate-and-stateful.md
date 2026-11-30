# Gate 2 — Immediate and stateful (sprayers and application)

The first material effect changes persisted sprayer, product, field, crop, neighbor, worker, water, waste or liability state.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action | Spray completion writes efficacy and residue to field/crop state | `src/farmbench/engine/crop-operations.ts#applySprayWorkOrder` |
| Registration/availability | Uncalibrated sprayer overapplies by bounded pct at settlement | `src/farmbench/engine/calibration.ts#sprayerOverapplyPct`, `#UNCALIBRATED_SPRAY_OVERAPPLY_PCT` |
| Handler | Coverage efficacy derives from product/field/weather truth | `src/farmbench/engine/crop-interventions.ts#sprayCoverageEfficacy`, `src/farmbench/engine/agronomy-spray-efficacy.ts#sprayEfficacyForField` |
| Engine mutation | Residue recorded per machine and field at application | `src/farmbench/engine/sprayer-hygiene.ts#recordSprayResidue` (called from `src/farmbench/engine/crop-operations.ts`) |
| Scheduler/Night caller | Drift complaints and REI entries persist from application | `src/farmbench/engine/crop-interventions.ts#applySprayDriftComplaints`, `#reiEntryOutcome` |
| Persisted state | Contamination factor persists per hygiene record | `src/farmbench/engine/sprayer-hygiene.ts#recordContamination` (committed-artifact), `#contaminationFactor` (committed-artifact), `#changeoverReason` (committed-artifact) |
| Observation/alert | Drift setback distance quantifies neighbor exposure | `src/farmbench/engine/weather.ts#driftSetbackDistanceM`, `#driftDepositionFactor` (committed-artifact) |
| Recovery action | Spill record/contain/clean transition persisted spill state | `src/farmbench/engine/machinery.ts#recordMachineSpill`, `#containMachineSpill`, `#cleanMachineSpill` |
| Buyer/disposal gate | Compliance violations recorded as persisted liability | `src/farmbench/engine/compliance.ts#recordViolation` |
| Ledger/NAV settlement | Waste duty and fines post through ledger | `src/farmbench/engine/waste-system.ts#chargeWasteDuty`, `#wasteInspectionOutcome` (committed-artifact) |

Verdict: Holds.
Evidence class: source-verified.
