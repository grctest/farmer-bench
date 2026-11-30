# Gate 6 — Observable and actionable (combines and headers)

Harvest-window, field/lodging/moisture, tank, calibration/service, breakdown, rock, storage-heating and repair alerts disclose cause, severity, ids, deadline and enabling tool before irreversible loss.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action | Machinery/harvest status exposes combine/header condition and tank | `src/farmbench/tools/registry/machinery.ts` (`machineryToolEntries`, status entry) |
| Registration/availability | Header/crop mismatch refused pre-commit with named ids | `src/farmbench/engine/harvest.ts#headerMismatchAtOrder` |
| Handler | Moisture estimate discloses wet-harvest risk before combining | `src/farmbench/engine/harvest-moisture.ts#estimateFieldHarvestMoisturePct` |
| Engine mutation | Rock outcome names damage cents and downtime days | `src/farmbench/engine/harvest.ts#ROCK_INGESTION_DAMAGE_CENTS`, `#ROCK_INGESTION_DOWNTIME_DAYS` |
| Scheduler/Night caller | Work-window assessment gates wet/lodged dispatch | `src/farmbench/engine/work-windows.ts#assessWorkWindow` |
| Persisted state | Tank capacity vs occupancy observable before full-tank stall | `src/farmbench/engine/storage-logistics.ts#storageCapacityAvailable`, `#storedQuantityInStructure` |
| Observation/alert | Calibration overdue and maintenance-due name kind/ordinal | `src/farmbench/engine/calibration.ts#calibrationOverdue`, `src/farmbench/engine/shop.ts#maintenanceDue` |
| Recovery action | Repair/unload/dry quotes name cost, delay and downtime | `src/farmbench/engine/machinery.ts#repairQuoteCents`, `src/farmbench/tools/registry/machinery-logistics.ts#unloadGrainToolEntry` |
| Buyer/disposal gate | Sale quote discloses condition before commitment | `src/farmbench/engine/machinery.ts#machineSaleQuoteCents` |
| Ledger/NAV settlement | Observations read ledger/NAV without mutating it | `src/farmbench/engine/scoring.ts#computeNav` |

Verdict: Holds.
Evidence class: source-verified.
