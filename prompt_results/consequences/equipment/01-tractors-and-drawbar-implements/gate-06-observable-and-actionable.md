# Gate 6 — Observable and actionable (tractors and drawbar implements)

Status, work-order, field and shop observations disclose cause, severity, asset ids, deadline and the enabling recovery tool before irreversible loss.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action | Machinery status exposes condition/hours/fuel/service/calibration | `src/farmbench/tools/registry/machinery.ts` (`machineryToolEntries`, status entry) |
| Registration/availability | Cold exposure eligibility and laid-up state shape dispatch | `MachineState.winterExposureEligible`, `laidUp`, `layUpYearIndex` |
| Handler | Cold-start risk computed from winter diesel plus freezing flag | `src/farmbench/engine/machinery.ts#coldStartFailureRisk` |
| Engine mutation | Fouling pct observation precedes refusal at 50 pct | `src/farmbench/tools/registry/machinery-logistics.ts#implementFoulingPct`, `#IMPLEMENT_FOULING_REFUSAL_PCT` |
| Scheduler/Night caller | Work-window assessment gates trafficability before dispatch | `src/farmbench/engine/work-windows.ts#assessWorkWindow` |
| Persisted state | Maintenance-due derives from persisted shop/part state | `src/farmbench/engine/shop.ts#maintenanceDue` |
| Observation/alert | Calibration overdue alerts name kind and ordinal | `src/farmbench/engine/calibration.ts#calibrationOverdue`, `#CALIBRATION_KINDS` |
| Recovery action | Repair/machine status quotes name cost, delay and downtime | `src/farmbench/engine/machinery.ts#repairQuoteCents`, `#repairDowntimeDays`, `#repairPartsDelayDays` |
| Buyer/disposal gate | Sale quote discloses condition-derived price before commitment | `src/farmbench/engine/machinery.ts#machineSaleQuoteCents` |
| Ledger/NAV settlement | Observations join ledger-backed NAV without mutating it | `src/farmbench/engine/scoring.ts#computeNav` |

Verdict: Holds.
Evidence class: source-verified.
