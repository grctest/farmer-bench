# Gate 6 — Observable and actionable (sprayers and application)

Label refusals, hygiene/calibration/service alerts, work-window and field/neighbor observations disclose cause, severity, ids, deadline and enabling tool in time.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action | Sprayer status and hygiene observations name machine/field state | `src/farmbench/tools/registry/sprayer-hygiene.ts#sprayerHygieneToolEntries`, `src/farmbench/engine/sprayer-hygiene.ts#sprayerHygieneAlerts` (committed-artifact) |
| Registration/availability | Label violation code returned before application | `src/farmbench/engine/application-constraints.ts#LABEL_VIOLATION_CODE` (committed-artifact), `#checkApplicationLabel` |
| Handler | Work-window verdict blocks wind/rain/trafficable misuse pre-commit | `src/farmbench/engine/work-windows.ts#assessWorkWindow`, `#workWindowGate` |
| Engine mutation | Calibration overdue names kind and ordinal | `src/farmbench/engine/calibration.ts#calibrationOverdue`, `#CALIBRATION_KINDS` |
| Scheduler/Night caller | Drift setback distance quantifies buffer exposure | `src/farmbench/engine/weather.ts#driftSetbackDistanceM` |
| Persisted state | Maintenance-due from persisted shop state | `src/farmbench/engine/shop.ts#maintenanceDue` |
| Observation/alert | REI entry outcome discloses re-entry deadline | `src/farmbench/engine/crop-interventions.ts#reiEntryOutcome` |
| Recovery action | Cleanout, rinsate disposal and repair quotes name cost/downtime | `src/farmbench/engine/sprayer-hygiene.ts#cleanSprayer`, `#disposeRinsate`, `src/farmbench/engine/machinery.ts#repairQuoteCents` |
| Buyer/disposal gate | Freeze-risk and cold-exposure observations precede winter damage | `src/farmbench/engine/machinery.ts#sprayerWaterFreezeRisk`, `#machineColdExposureLossPct` |
| Ledger/NAV settlement | Violation and waste-duty observations precede fines posting | `src/farmbench/engine/compliance.ts#recordViolation`, `src/farmbench/engine/waste-system.ts#chargeWasteDuty` |

Verdict: Holds.
Evidence class: source-verified.
