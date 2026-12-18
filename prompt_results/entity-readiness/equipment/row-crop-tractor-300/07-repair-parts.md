# Stage 7: Repair and parts

**Stage verdict: Fully functional** — evidence class **source-verified**; no runtime probe.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | `repair_machine` (`machinery-repair.ts#repairToolEntries`, order 46) and `manage_shop` (`shop.ts#shopToolEntries`) registered once with typed schemas. |
| Reachable | PASS | Yard path gated on spare-parts lot + employed worker skill ≥0.5; `NO_OPERATOR`, `INSUFFICIENT_SKILL`, `PARTS_UNAVAILABLE`, `INSUFFICIENT_CASH` named. |
| Executed | PASS | Handler quotes through `machineRepairQuote`, posts once via `postOnceKeyedLedgerEntry`, stamps downtime. |
| Effective | PASS | Condition restored at ready tick; paused operator orders resume from persisted list; NAV debited once. |
| Observable and recoverable | PASS | `REPAIR_ALREADY_PENDING`, `ALREADY_SETTLED`, `MACHINE_AT_FULL_CONDITION`; resume list in status. |
| Settled and durable | PASS | `repairLedgerOnceKey` once-key guard; parts inventory decremented; resume list rewritten. |
| Repeatable and economical | NOT VERIFIED | No fixed-seed run. |

## Trace

- **Quote authority.** `repairQuoteCents` (`machinery.ts:1042`) = max(1, round(resaleBasis × gain/100)) × 1.5 when express (`REPAIR_EXPRESS_MULTIPLIER` 1.5). `dealerRepairQuoteCents` uses current resale as basis; published full-basis quote retained for audit only. `repairNetNavCents` = `repairValueGainCents` − charged cost (lines 1078–1102).
- **Downtime.** `repairDowntimeDays` base 2/4 + `repairPartsDelayDays` (0 in stock / 5 peak / 2 otherwise), −1 express, −1 yard, floor 1 (`machinery.ts:997–1039`). `machineRepairQuote` sets yard `labourCents = round(quote/2)` and `partsCents` from the consumed lot, dealer `partsCents = 0` (`machinery.ts:1129–1172`).
- **Yard path.** Requires a `spare-parts` lot with quantity ≥1 and a worker with `skill ≥ 0.5` and not injured/ill/exhausted; consumes 4 crew-hours (`REPAIR_YARD_LABOUR_HOURS = 4`, `machinery-repair.ts:40, 356`); owner-only farms record workload hours instead.
- **Resume wiring.** `pausedWorkOrderIdsForMachine` captures `paused_operator` orders bound to the machine; the list is persisted as `repairResumeWorkOrderIds` and rewritten on every repair so a stale list cannot resume orders the new job never paused; `createMachinerySystem`'s completion pass resumes exactly that record (`machinery.ts:1178–1192`, B489).
- **Once-key posting.** `repairLedgerOnceKey(machineId, job:condition:gain)` + `hasLedgerOnceKey` guard before any write; `postOnceKeyedLedgerEntry` posts `repairs` debit of `quote.totalCents` (parts + labour) once (`machinery-repair.ts:322–334, 415–425`).
- **Shop.** `manage_shop` (`shop.ts#SHOP_PARTS`: oil filter 2500¢/2 d, belt 4000/3, hose 3200/2, bearing 5500/5, shear pin 800/1) orders parts with delivery day and sequences repair jobs against `DEFAULT_SHOP_BAY_HOURS` 16; `completeRepairJob` calls the same `repairMachine` and clears `outOfService`.
- **Symbols.** `machinery.ts#repairQuoteCents`, `#repairPartsDelayDays`, `#repairDowntimeDays`, `#repairNetNavCents`, `#machineRepairQuote`, `#pausedWorkOrderIdsForMachine`; `machinery-repair.ts#repairToolEntries`, `#REPAIR_YARD_LABOUR_HOURS`; `shop.ts#orderParts`, `#openRepairJob`, `#completeRepairJob`, `#SHOP_PARTS`; `ledger.ts#postOnceKeyedLedgerEntry`, `#hasLedgerOnceKey`, `#repairLedgerOnceKey`.

## Entity-specific checks

- Express costs 1.5×; yard repair costs half the cash quote plus a consumed spare-parts lot and 4 crew-hours of a skill ≥0.5 worker — source-verified.
- NAV debits the true cost once via the once-key; a replay returns `ALREADY_SETTLED`.
- Return-to-service is 2/4 days plus parts delay (2/5/0), shortened by express/yard — source-verified.
- Costly given the 21-day replacement lead: a broken 300 hp tractor with parts ordered at peak is down 7 days.

## Findings

- No stage-specific finding.

Back to the [pack index](README.md).
