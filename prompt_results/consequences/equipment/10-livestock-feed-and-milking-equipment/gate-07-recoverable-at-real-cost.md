# Gate 7 — Recoverable at real cost (feed/milking)

Service, calibration, cleanout, vet/health work, cooling repair, dumped-milk disposal and replacement are reachable, bounded and charged once without erasing history.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | `schedule_maintenance`, `calibrate_equipment`, `repair_machine`, `manage_shop`, health-work actions, lay-up/draw-from-layup | `src/farmbench/tools/registry/machinery-repair.ts#repairToolEntries`, `src/farmbench/tools/registry/machinery-logistics.ts#calibrateToolEntry` |
| Registration/availability predicate | Repair gated on parts stock and downtime; `bulkTankServiceable` gates valid cooling; `herdWorkCompletionGate` gates work completion | `src/farmbench/engine/machinery.ts#repairPartsDelayDays`, `#repairDowntimeDays`, `src/farmbench/engine/dairy-operations.ts#bulkTankServiceable`, `src/farmbench/engine/herd-work.ts#herdWorkCompletionGate` |
| Handler | Shop jobs `orderParts` -> `openRepairJob` -> `completeRepairJob`; health outcomes via `recordHealthTaskOutcome`; calibration consequences via `applyCalibrationConsequences` | `src/farmbench/engine/shop.ts#orderParts`, `#openRepairJob`, `#completeRepairJob`, `src/farmbench/engine/machinery-system.ts#applyCalibrationConsequences`, `src/farmbench/engine/herd-health-programme.ts#recordHealthTaskOutcome` |
| Engine mutation | `repairMachine` bounded restore; `runScheduledMaintenance` clears overdue; `checkMachineConfigure` re-validation after calibration; dumped milk removed via `tankDumpShare`/`dumpedMilkLossCents` | `src/farmbench/engine/machinery.ts#repairMachine`, `src/farmbench/engine/machinery-system.ts#runScheduledMaintenance`, `src/farmbench/engine/dairy-operations.ts#tankDumpShare`, `#dumpedMilkLossCents` |
| Scheduler/Night caller | Downtime pauses milking/feeding; `readyTick`/`outOfService` prevent rebinding until done | `src/farmbench/engine/scheduler/work-orders.ts#advanceWorkOrder` |
| Persisted state | Post-recovery condition/quality with retained history; parts inventory; downtime counters | `src/farmbench/engine/dairy-operations.ts#milkGrade` |
| Observation/alert | Quotes and alerts disclose parts/labour/downtime and bounded gain before commitment | `src/farmbench/engine/machinery.ts#repairQuoteCents` |
| Recovery action | This gate's subject: each recovery is idempotent per stamp/completion (no double-charge or double-heal on retry) | `src/farmbench/engine/shop.ts#completeRepairJob` |
| Buyer/disposal gate | Post-repair sale/collateral uses restored condition plus history without compounding | `src/farmbench/engine/machinery.ts#resaleValueAtCondition` |
| Ledger/NAV settlement | Cash, parts, labour, downtime and disposal post once in integer cents | `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/scoring.ts#computeNav` |

MISSING — spill cleanup and fire recovery writers (no damage writer, so no recovery writer is reachable). Unclean-changeover cleanout as a distinct persisted state/cost path is partially traced — recorded in F-D5. See findings.

Verdict: **Partially functional**

Evidence class: source-verified
