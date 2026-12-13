# Stage 8: Repair and parts

Verdict: **Functional**.

## Evidence matrix

| Trace element | Evidence |
|---|---|
| Public tool/action | `repair_machine` (`src/farmbench/tools/registry/machinery-repair.ts#repairToolEntries`, `:51-90`). |
| Schema | `machineId`, `conditionGain` 1-100 default 20, `vendor` `dealer|yard`, `workerId`, `express`. |
| Quote | `src/farmbench/engine/machinery.ts#repairQuoteCents` (`:1078-1090`); yard halves labour and adds stocked parts (`#machineRepairQuote`, `:1180-1229`). |
| Downtime | `#repairDowntimeDays` (`:1047-1075`): 2/4 base, + 0/5/2 parts delay, −1 express, −1 yard, floor 1. |
| Paths | Dealer, dealer express, yard (stocked parts, skill ≥ 0.5, 4 crew hours, half cash). |
| Rejection safety | Gates before any write (`machinery-repair.ts:90-350`). |
| Idempotency | `repairCompletionKey`, `applyIdempotentRepair`, once-keyed ledger. |
| Persisted state | `readyTick`, `repairTimeDays`, `repairVendor`, `partsStatus`, `workshopJobId`, `repairResumeWorkOrderIds`, `lastRepairKey`. |
| Observation | `get_machinery_status` repair fields. |
| Ledger / NAV | `repairs` debit, `cash` and `inventory` credits; NAV from condition. |
| Evidence class | source-verified. |

## Assessment

All three paths are reachable through one exact schema; a rejected quote
consumes nothing; an accepted job restores the quoted condition after the
quoted downtime. The brief's "parts at 0/5/2" is the downtime delay, not a
parts price.

## Gaps

None.
