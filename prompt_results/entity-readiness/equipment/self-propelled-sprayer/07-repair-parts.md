# 7. Repair and parts

## Scope

Verify `repair_machine` quotes through `repairQuoteCents` and `repairNetNavCents`, downtime 2 or 4 days plus parts delay 0/5/2, −1 express, −1 yard, floored at 1; express 1.5×; yard half price plus spare-parts lot plus worker skill ≥ 0.5 for 4 crew hours; NAV debits the true cost once.

## Evidence matrix

| Trace element | Value (source-verified on 2026-12-29) |
|---|---|
| Tool | `repair_machine` (order 46, phase `M/A/E`, `src/farmbench/tools/registry/machinery-repair.ts#repairToolEntries`) |
| Schema | `machineId`, `conditionGain` (1..100, default 20), `vendor` (`dealer`/`yard`), `workerId`, `express`; closed schema |
| Quote authority | `machineRepairQuote` (`src/farmbench/engine/machinery.ts`) → `dealerRepairQuoteCents(machine, gain, express)` + downtime; `repairQuoteCents` (full-basis) retained for audit; `repairNetNavCents` = value gain − cost |
| Downtime | `repairDowntimeDays`: base 2 if gain ≤ 20 else 4; `+ repairPartsDelayDays(partsInStock, peak)` (0 in stock / 5 peak / 2 otherwise); `− 1` express; `− 1` yard; `max(1, …)` |
| Express | `REPAIR_EXPRESS_MULTIPLIER = 1.5` applied to the quote |
| Yard path | Half cash (`quotedCents / 2` labour) + a consumed `spare-parts` lot (`PARTS_UNAVAILABLE` if none); worker must be employed, uninjured, fatigue < 90 and `skill ≥ 0.5` (`INSUFFICIENT_SKILL`); consumes `REPAIR_YARD_LABOUR_HOURS = 4` via `updateWorkerDay`; owner-only fallback stays skill-exempt with a fatigue gate |
| Dealer path | Full quote; parts stock from any `spare-parts ≥ 1` lot skips the parts delay; express/ordered stamped in `partsStatus` |
| Ledger | `machineRepairQuote` total = parts + labour; `repair_machine` posts `repairs` debit / `cash` credit for `quote.labourCents` (parts leg credited from inventory), `applyEffects` recomputes cash; once-key `repairLedgerOnceKey` prevents double-post (`ALREADY_SETTLED`) |
| Persistence | `machine.outOfService = true`, `readyTick = readyTickAfterDays(ticks, days)`, `repairTimeDays`, `repairVendor`, `partsStatus`, `workshopJobId`, `repairResumeWorkOrderIds` rewritten from `pausedWorkOrderIdsForMachine` |
| Resume | On completion (`completeReadyRepairs`), `repairMachine` applies the gain; paused operator orders resume; a stale resume list cannot resume new unpaused orders |
| NAV | `repairNetNavCents(machine, gain, cost)` = NAV uplift (on the used-sale-haircut basis) − cost; `withRecomputedResale` is the single condition write |
| Gates | `UNKNOWN_MACHINE`, `MACHINE_AT_FULL_CONDITION`, `REPAIR_ALREADY_PENDING`, `NO_OPERATOR`, `OPERATOR_EXHAUSTED`, `INSUFFICIENT_SKILL`, `PARTS_UNAVAILABLE`, `INSUFFICIENT_CASH` (names `borrow_operating_line`), `ALREADY_SETTLED` |

## Gate verdicts

- **Exposed**: yes.
- **Reachable**: yes — dealer needs cash; yard needs a spare-parts lot + qualified hand.
- **Executed**: yes — handler computes the quote and posts ledger.
- **Effective**: yes — condition + NAV uptick and downtime persisted; NAV debits the true charged amount once.
- **Observable/recoverable**: yes — `get_machinery_status` exposes `partsStatus`, `readyTick`, `repairTimeDays`, `workshopJobId`; rejections name the recovery action.
- **Settled/durable**: yes — persisted fields + ledger.
- **Repeatable/economical**: static only.

## Stage verdict

**Fully functional (static)**.

## Findings

None open in this stage.

