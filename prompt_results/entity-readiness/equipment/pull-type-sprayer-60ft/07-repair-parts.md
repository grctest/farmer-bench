# 07 — Repair and parts

## Verdict

**Fully functional (source-verified).** The repair quote, downtime, express
premium, yard skill gate, parts stock/lead time and idempotent ledger posting
are all live. No dedicated findings.

## Evidence matrix

| Requirement | Source | Result | Evidence |
|---|---|---|---|
| Repair quote | `machinery.ts#repairQuoteCents` (published) and `#machineRepairQuote` (authority) | NAV-consistent quote; `parts + labour` equals the `repairs` debit | source-verified |
| 2 or 4 day downtime | `#repairDowntimeDays` | base = gain ≤20 ? 2 : 4; + parts delay; −1 express; −1 yard; floor 1 | source-verified |
| Parts delay | `#repairPartsDelayDays` | 0 in stock, 5 peak season (days 110–150, 270–310), else 2 | source-verified |
| Express | `REPAIR_EXPRESS_MULTIPLIER = 1.5`, −1 day | live | source-verified |
| Yard repair | half cash + stocked spare part, skill ≥0.5, 4 crew-hours | `repair_machine` handler (`INSUFFICIENT_SKILL`, `PARTS_UNAVAILABLE`, `REPAIR_YARD_LABOUR_HOURS`) | source-verified |
| Blocked while in repair | `outOfService: true`, `readyTick = ticks + days × 4`; `machineCapabilityVerdict` refuses `MACHINE_OUT_OF_SERVICE` | active | source-verified |
| Rejected repair is non-destructive | Each refusal returns `{ state, code }` before any ledger/parts write | active | source-verified |
| Single settlement | `repairLedgerOnceKey(machineId, jobId:condition:gain)` + `hasLedgerOnceKey` → `ALREADY_SETTLED` | active | source-verified |
| Repair completion resumes pause | `repairResumeWorkOrderIds` captured by `pausedWorkOrderIdsForMachine`; completion pass resumes them | active | source-verified |
| Repaired condition posts once | `repairMachine(machine, gain, cost)` then `withRecomputedResale` | active | source-verified |

## Trace

`repair_machine` (`repairToolEntries`, order 46) →
validate machine/gain → `REPAIR_ALREADY_PENDING` if `readyTick > ticks` →
vendor check → yard: resolve hand, skill ≥ 0.5, consume 1 spare-parts lot, else
dealer → `partsInStock` + `isPeakRepairSeason` → `machineRepairQuote` →
`repairLedgerOnceKey` guard → `INSUFFICIENT_CASH` check → `updateWorkerDay(4h)`
for yard → `repairMachine` sets condition, `outOfService: true`,
`readyTick`, `repairVendor`, `partsStatus`, `repairResumeWorkOrderIds` →
`postOnceKeyedLedgerEntry(repairs debit, cash credit labour, inventory credit
parts)`.

`createMachinerySystem.completeReadyRepairs` returns the machine on ticks ≥
`readyTick`.

## Findings

None. (The repair path satisfies the prompt's stated requirements.)

## Regression scenarios

- Positive: condition 50 sprayer, gain 20, dealer stocked off-peak, express →
  cost 1.5×, downtime 1 day (base 2 − 1), `outOfService` until the ready tick,
  resumes paused spray order on completion.
- Negative: yard repair with skill 0.4 → `INSUFFICIENT_SKILL`, no ledger or
  parts change; re-post same repair key → `ALREADY_SETTLED`.

