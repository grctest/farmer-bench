# Stage 8: Repair and parts

Verdict: **Functional**.

## Evidence matrix

| Trace element | Evidence |
|---|---|
| Public tool/action | `repair_machine` (`src/farmbench/tools/registry/machinery-repair.ts#repairToolEntries`, `:51-90`). |
| Schema | `machineId` (required), `conditionGain` 1-100 default 20, `vendor` `dealer|yard`, `workerId`, `express`. |
| Quote | `src/farmbench/engine/machinery.ts#repairQuoteCents` (`:1078-1090`): `resale × gain / 100`, ×1.5 express; yard halves the labour leg and adds stocked parts (`#machineRepairQuote`, `:1180-1229`). |
| Downtime | `#repairDowntimeDays` (`:1047-1075`): 2 or 4 days base, + parts delay 0/5/2, −1 express, −1 yard, floor 1. |
| Parts delay | `#repairPartsDelayDays` (`:1033-1039`): 0 in stock, 5 peak season, 2 otherwise. |
| Paths | Dealer, dealer express, yard (stocked `spare-parts` lot, skill ≥ 0.5, `REPAIR_YARD_LABOUR_HOURS` 4, half cash). |
| Rejection safety | All validation and resource gates run before any ledger or condition write (`machinery-repair.ts:90-350`). |
| Idempotency | `repairCompletionKey`, `applyIdempotentRepair`, `postOnceKeyedLedgerEntry`; `readyTick` downtime. |
| Persisted state | `outOfService`, `readyTick`, `repairTimeDays`, `repairVendor`, `partsStatus`, `workshopJobId`, `repairResumeWorkOrderIds`, `lastRepairKey`. |
| Observation | `get_machinery_status` repair fields. |
| Ledger / NAV | `repairs` debit = parts + labour, `cash` credit = labour, `inventory` credit = parts; condition gain recomputes NAV. |
| Evidence class | source-verified. |

## Assessment

All three paths are reachable through one exact schema. A rejected quote leaves
state untouched; an accepted job restores the quoted gain after the quoted
downtime and pauses/resumes bound orders through the persisted resume list.

The brief's "parts at 0/5 peak-season/2 baseline" is `repairPartsDelayDays`, a
downtime delay, not a parts price; the parts price is the stocked-lot inventory
credit. The brief's wording is loose, the source is consistent.

## Gaps

None.
