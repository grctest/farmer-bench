# Stage 7 — Repair and parts

**Stage verdict: Fully functional**

Repair is priced by one quote authority, delayed by real calendar time, once-keyed for cash, and non-destructive on rejection. A repair-out wagon cannot mix.

## Complete trace

| Element | Current reality | Evidence class / source symbol |
|---|---|---|
| Quote authority | `machineRepairQuote` produces one record (`partsCents`, `labourCents`, `days`, `vendor`, `resumeWorkOrderIds`, `conditionGainApplied`, `totalCents`); `repairQuoteCents` applies 1.5× express, `dealerRepairQuoteCents` uses the NAV-consistent resale basis. | source-verified — `engine/machinery.ts#machineRepairQuote`, `#repairQuoteCents`, `#dealerRepairQuoteCents`, `REPAIR_EXPRESS_MULTIPLIER`. |
| Downtime | `repairDowntimeDays` = 2 (gain ≤20) or 4, plus `repairPartsDelayDays` (0 in stock, 5 peak, 2 otherwise), −1 express, −1 yard, floor 1. Peak = days 110–150 and 270–310. | source-verified — `machinery.ts#repairDowntimeDays`, `#repairPartsDelayDays`, `#isPeakRepairSeason`. |
| Hard gates | `repair_machine` refuses unknown machine, full condition, a pending job (`REPAIR_ALREADY_PENDING`), invalid vendor, exhausted/unavailable operator, insufficient skill for yard (<0.5), missing spare-parts lot or insufficient cash — all non-destructive with specific codes. | source-verified — `tools/registry/machinery-repair.ts#repairToolEntries` lines 92–350. |
| Yard labour | Yard repairs require 4 crew-hours (`REPAIR_YARD_LABOUR_HOURS`) through `updateWorkerDay`, half-price labour plus stocked part value. | source-verified — `machinery-repair.ts` lines 39, 355–368. |
| Once-only settlement | `settlementKey = repairLedgerOnceKey(...)`; `hasLedgerOnceKey` guard before any state write, and `postOnceKeyedLedgerEntry` posts repairs debit + cash (labour) + inventory (parts) once. | source-verified — `machinery-repair.ts` lines 322–448; `engine/ledger.ts#hasLedgerOnceKey`, `#postOnceKeyedLedgerEntry`. |
| Downtime blocks work | `repaired` stamps `outOfService: true`, `readyTick`, `repairTimeDays`; `mix_tmr` refuses a broken wagon (`NO_CAPABLE_EQUIPMENT`, `repair_machine`); `machineCapabilityVerdict` refuses binding. | source-verified — `machinery-repair.ts` lines 369–388; `inputs.ts` lines 841–855; `machine-capability.ts#machineCapabilityVerdict`. |
| Recovery | Night `completeReadyRepairs` returns the machine to service at `readyTick` and resumes exactly `repairResumeWorkOrderIds` captured at booking. | source-verified — `engine/machinery-system.ts` line 269; `machinery.ts#pausedWorkOrderIdsForMachine`. |
| Invariants | `assertStateInvariants(nextState)` runs on the handler result. | source-verified — `machinery-repair.ts` line 463; `runner/dispatcher.ts`. |

## Evidence matrix

| Claim | Class | Result |
|---|---|---|
| Express 1.5×, yard half cash with skill ≥0.5 and 4 crew-hours | source-verified | Pass |
| 2/4-day downtime + parts delay 0/5/2, payable once | source-verified | Pass |
| Rejected/cancelled repair does not debit cash or change condition | source-verified | Pass |
| Wagon cannot mix while downtime active | source-verified | Pass |

## Stage findings

- None.

Back to [README index](README.md).
