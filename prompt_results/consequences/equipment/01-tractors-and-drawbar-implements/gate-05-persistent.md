# Gate 5 — Persistent (tractors/tillage)

Condition, hours, odometer, service debt, compaction, residue, seedbed stamps and fuel state survive ticks, phases and the crop-year rollover.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | No maintenance, sale, transfer or rollover tool clears wear, hours, debt, calibration ordinals or soil state | `src/farmbench/tools/registry/machinery-repair.ts#repairToolEntries` |
| Registration/availability predicate | `calibrationOverdue` treats never-calibrated as overdue from day one and lapses by ordinal arithmetic — rollover cannot clear it | `src/farmbench/engine/calibration.ts#calibrationOverdue`, `#CALIBRATION_INTERVAL_DAYS` |
| Handler | `applyMachineWear` accumulates on persisted hours/condition; repair adds bounded gain without erasing history | `src/farmbench/engine/machinery.ts#applyMachineWear`, `#repairMachine` |
| Engine mutation | `compactionUplift` and `tillagePolicySettlement` write long-lived `deepCompaction`/`rootingDepthCm`/`residueKgHa`/`weedSeedbank` effects | `src/farmbench/engine/soil-grading.ts#compactionUplift`, `src/farmbench/engine/tillage-policy.ts#tillagePolicySettlement` |
| Scheduler/Night caller | Lay-up is year-scoped (`laidUp`, shed capacity) and returns capacity without creating phantom slots; cold-exposure losses persist | `src/farmbench/engine/machinery-system.ts#createMachinerySystem` (lay-up/cold seams) |
| Persisted state | Last-service clocks, calibration ordinals, `lastTillageYearIndex/Day`, fuel grade/quantity, repair debt, missed-window liabilities | `src/farmbench/engine/machinery.ts#machineHoursUntilService`, `src/farmbench/engine/state/foundation-seams.ts#TILL_SETTINGS_DEFAULTS` |
| Observation/alert | Overdue/service-due alerts recompute from persisted clocks each tick, including after rollover | `src/farmbench/engine/observe-alerts.ts` |
| Recovery action | Repair preserves residual damage and history; resale after repair prices post-repair condition, not new | `src/farmbench/engine/machinery.ts#repairValueGainCents` |
| Buyer/disposal gate | Ownership transfer carries condition/hours/debt; `auctionSettlement` settles the same truth | `src/farmbench/engine/machinery.ts#auctionSettlement` |
| Ledger/NAV settlement | Repair debt and fuel liabilities are ledger-persisted; `computeNav` reads live condition, so year-boundary NAV reflects carried damage | `src/farmbench/engine/scoring.ts#computeNav` |

At day 365/year rollover there is no silent reset of condition, hours, odometer,
calibration ordinals, service debt, fuel state, compaction, residue, seedbed or
missed-window liabilities.

Verdict: **Fully functional**

Evidence class: source-verified
