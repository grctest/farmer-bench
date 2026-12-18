# Stage 7: Repair and parts

**Stage verdict: Fully functional** — evidence class **source-verified**; no runtime probe.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | `repair_machine` in `repairToolEntries` (order 46) with declared inputSchema |
| Reachable | PASS | `machinery` domain active; repair available M/A/E; enabling tools disclosed |
| Executed | PASS | `machineRepairQuote` → settlement once-key → `assertStateInvariants` |
| Effective | PASS | condition and NAV restored; machine out of service until ready tick |
| Observable and recoverable | PASS | `REPAIR_ALREADY_PENDING`, `INSUFFICIENT_CASH`, `PARTS_UNAVAILABLE`, `INSUFFICIENT_SKILL` codes |
| Settled and durable | PASS | `postOnceKeyedLedgerEntry` posts parts + labour once; `completeReadyRepairs` restores service |
| Repeatable and economical | NOT VERIFIED | no fixed-seed run executed |

## Trace

`repairQuoteCents` (`machinery.ts:1042`) prices `resaleValueCents × conditionGain/100` with a 1.5× express premium; `repairDowntimeDays` (`machinery.ts:1011`) gives base 2 (gain ≤20) or 4 days, plus `repairPartsDelayDays` of 0 in stock, 5 at peak (`isPeakRepairSeason`: days 110–150, 270–310), 2 otherwise, minus 1 for express and 1 for yard, floored at 1. `machineRepairQuote` (`machinery.ts:1129`) is the single quote authority: yard labour is half the NAV-consistent dealer quote plus the stocked part's book value; dealer labour is the full quote; `resumeWorkOrderIds` are persisted from `pausedWorkOrderIdsForMachine`.

`repair_machine` (`tools/registry/machinery-repair.ts#repairToolEntries`) refuses an in-progress repair (`REPAIR_ALREADY_PENDING`), a full-condition unit, an invalid vendor, an unknown/exhausted worker, a yard job without a stocked `spare-parts` lot, a skill <0.5 hand, and insufficient cash — all before any state write, so a rejected repair debits nothing. It consumes one spare-parts lot for yard repairs, charges 4 crew hours (`REPAIR_YARD_LABOUR_HOURS`), sets `outOfService: true` with `readyTick = readyTickAfterDays(...)`, and posts one balanced ledger line under `repairLedgerOnceKey`. `assertStateInvariants(nextState)` runs before returning. A subsoiler under repair cannot till: `resolveFleetBinding` and the Night wear pass both refuse `outOfService` machines, and `completeReadyRepairs` resumes only the persisted paused operator orders (subject to trafficability and operator availability).

## Entity-specific checks

- Deep-rip shank failures route to the same `repair_machine` path (`IMPLEMENT_STRUCTURAL_BREAK` notice names it as the enabling tool).
- Quote and condition change post once through the ledger (`settlementKey` binds machine, job, condition and gain) and survive replay.

## Findings

- No stage-specific finding.

Back to the [pack index](../README.md).
