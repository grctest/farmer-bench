# Stage 8: Repair and parts

Verdict: **Functional**.

## Evidence matrix

| Trace element | Evidence |
|---|---|
| Public tool/action | `repair_machine` (`src/farmbench/tools/registry/machinery-repair.ts#repairToolEntries`, `machinery-repair.ts:51-90`). |
| Schema | Closed `Type.Object`: `machineId` (required), `conditionGain` 1-100 default 20, `vendor` `dealer|yard`, `workerId`, `express` (`machinery-repair.ts:61-89`). |
| Handler | `machinery-repair.ts:90-470`. |
| Quote | `src/farmbench/engine/machinery.ts#repairQuoteCents` (`machinery.ts:1078-1090`): `max(1, round(resale × gain / 100)) × 1.5` for express; yard labour is half the quote plus stocked parts (`#machineRepairQuote`, `machinery.ts:1180-1229`). |
| Downtime | `#repairDowntimeDays` (`machinery.ts:1047-1075`): base 2 (gain ≤ 20) or 4, plus parts delay `#repairPartsDelayDays` 0/5/2 (in stock / peak / baseline), −1 express, −1 yard, floor 1. |
| Parts paths | dealer cash-only; express dealer (+50% cash, one day faster); yard (stocked `spare-parts` lot, skill ≥ 0.5, four crew hours via `REPAIR_YARD_LABOUR_HOURS`, half cash). |
| Rejection safety | Unknown machine, invalid gain, bad vendor, no/exhausted operator, skill < 0.5, no parts lot, insufficient cash all return before any condition or ledger write. |
| Idempotency | `repairCompletionKey` / `applyIdempotentRepair` (`machinery.ts:2620-2671`) plus `postOnceKeyedLedgerEntry`; the machine is `outOfService` until `readyTick`. |
| Persisted state | `condition`, `outOfService`, `readyTick`, `repairTimeDays`, `repairVendor`, `partsStatus`, `workshopJobId`, `repairResumeWorkOrderIds`, `lastRepairKey`. |
| Observation | `get_machinery_status` publishes `readyTick`, `partsStatus`, `repairTimeDays`, `repairVendor`, `repairResumeWorkOrderIds`. |
| Ledger / NAV | `repairs` debit = parts + labour; `cash` credit = labour; `inventory` credit = parts. Condition gain recomputes resale/NAV. |
| Evidence class | source-verified. |

## Assessment

All three paths are reachable through one exact schema. A rejected quote returns
the input state unchanged, and the accepted job restores exactly the quoted
condition after the quoted downtime; the resume list is rewritten (including
empty) so a stale list cannot resume orders the new job never paused.

The brief's "prices parts at 0/5 peak-season/2 baseline" describes
`repairPartsDelayDays`, which is a **downtime delay** in days, not a parts
price. The parts price is the stocked-lot inventory credit on the yard path.
The source is internally consistent; only the brief's wording is loose.

## Gaps

None.
