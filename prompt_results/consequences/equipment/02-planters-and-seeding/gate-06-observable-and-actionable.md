# Gate 6 — Observable and actionable (planters and seeding)

Planting deadlines, stand counts, calibration/service/breakdown alerts and field status disclose cause, severity, ids, deadline and enabling tool before loss.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action | Machinery/field status exposes planter condition, calibration, fuel | `src/farmbench/tools/registry/machinery.ts` (`machineryToolEntries`, status entry) |
| Registration/availability | Catalog-window warning fires before out-of-window planting | `src/farmbench/tools/work-order-planning.ts#outsideCatalogWindowWarning`, `#plantingWindowDeadlines` |
| Handler | Frost stand-fail check predicts cold planting loss | `src/farmbench/tools/work-order-planning.ts#plantingFrostStandFails` |
| Engine mutation | Soil-temp gate and crusting loss quantified pre-emergence | `src/farmbench/engine/timing-curves.ts#calibratedPlantingSoilTempGate`, `#crustingEmergenceLossFraction` |
| Scheduler/Night caller | Work-window assessment gates cold/wet dispatch | `src/farmbench/engine/work-windows.ts#assessWorkWindow` |
| Persisted state | Maintenance-due from persisted shop state | `src/farmbench/engine/shop.ts#maintenanceDue` |
| Observation/alert | Calibration overdue alerts name kind and ordinal | `src/farmbench/engine/calibration.ts#calibrationOverdue` |
| Recovery action | Replant trigger names the paid recovery path | `src/farmbench/engine/timing-curves.ts#replantTriggered` |
| Buyer/disposal gate | Sale quote discloses condition before commitment | `src/farmbench/engine/machinery.ts#machineSaleQuoteCents` |
| Ledger/NAV settlement | Observations read ledger/NAV without mutating it | `src/farmbench/engine/scoring.ts#computeNav` |

Verdict: Holds.
Evidence class: source-verified.
