# Gate 06 — Observable and actionable

Scouting, weed, field-condition, calibration and implement observations disclose cause, ids and recovery in time.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Weed alerts | Management alerts with tools | src/farmbench/engine/observe-alerts.ts#weedManagementAlerts |
| Timing views | Timing outcome in views | src/farmbench/engine/observe-views.ts#weedPassTimingOutcome |
| Machine status | Status tool | src/farmbench/tools/registry/machinery-logistics.ts#implementFoulingPct |
| Calibration | Overdue disclosure | src/farmbench/engine/calibration.ts#calibrationOverdue |
| Breakdown | Hazard observable | src/farmbench/engine/machinery.ts#breakdownHazard |
| Service hours | Hours until service | src/farmbench/engine/machinery.ts#machineHoursUntilService |
| Cold risk | Cold-start risk notice | src/farmbench/engine/machinery.ts#coldStartFailureRisk |
| Fouling gate | Cleaning gate refusal | src/farmbench/tools/registry/machinery-logistics.ts#implementCleaningGate |
| Build observation | Agent-visible state | src/farmbench/engine/observe.ts#buildObservation |
| Treatment cost | Priced alternative disclosed | src/farmbench/engine/pests.ts#weedSpeciesTreatmentChargeCents |

Verdict: Pass — cause, ids, deadlines and enabling tools are disclosed.

Evidence class: source-verified
