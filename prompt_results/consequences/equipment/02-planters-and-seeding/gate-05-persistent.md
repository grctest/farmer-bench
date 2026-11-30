# Gate 5 — Persistent (planters/seeding)

Wear, hours, calibration, seed debt, compaction, failed stands and crop-year history survive ticks, phases and the crop-year rollover.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | No calibration, sale, transfer, donation or rollover tool clears wear, ordinals, debt, compaction or stand failure | `src/farmbench/tools/registry/machinery-repair.ts#repairToolEntries` |
| Registration/availability predicate | `calibrationOverdue` lapses by ordinal vs interval (planter 365 d); rollover advances ordinals, never resets them | `src/farmbench/engine/calibration.ts#calibrationOverdue`, `#CALIBRATION_INTERVAL_DAYS` |
| Handler | `applyCalibrationConsequences` applies the overdue debit to active work each tick from persisted ordinals | `src/farmbench/engine/machinery-system.ts` (`applyCalibrationConsequences`) |
| Engine mutation | Wet-planting compaction and crusting losses write season-persistent field state; failed stands stay failed until replanted | `src/farmbench/engine/soil-grading.ts#compactionUplift`, `src/farmbench/engine/timing-curves.ts#replantTriggered` |
| Scheduler/Night caller | Lay-up/winterization is year-scoped; thaw/readiness restores capacity without phantom slots | `src/farmbench/engine/machinery-system.ts#createMachinerySystem` |
| Persisted state | Engine hours, odometer, last-service clocks, calibration ordinals, seed debt, compaction, receivables | `src/farmbench/engine/machinery.ts#machineHoursUntilService`, `#machineServiceOverdue` |
| Observation/alert | Post-rollover alerts recompute from carried clocks/ordinals/stands, so season-2 neglect is visible at opening | `src/farmbench/engine/observe-alerts.ts` |
| Recovery action | Repair preserves residual wear/history; recalibration clears future debits only | `src/farmbench/engine/machinery.ts#repairMachine` |
| Buyer/disposal gate | Transfers, donations, forced sales and collateral carry wear/debt/stand truth; no reset on ownership change | `src/farmbench/engine/machinery.ts#machineSaleQuoteCents`, `#auctionSettlement` |
| Ledger/NAV settlement | Unpaid repairs, seed debt and receivables persist as ledger/liability state into the next year | `src/farmbench/engine/ledger.ts#postLedgerEntry` |

At rollover there is no reset of hours, service/calibration ordinals, seed debt,
compaction, stand failure, contamination (none exists to persist) or receivables.

Verdict: **Fully functional**

Evidence class: source-verified
