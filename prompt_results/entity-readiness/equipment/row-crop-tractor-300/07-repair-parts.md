# 7. Repair and parts

## Scope

Verify `repair_machine` quoting through `repairQuoteCents`/`repairNetNavCents`, the 2/4 day base plus parts delay, express 1.5x, the yard path (half cash, stocked spare-parts lot, worker skill >= 0.5, 4 crew-hours), and single NAV/cash settlement.

## Evidence matrix

| Gate | Tool / action (schema) | Engine symbol | Predicate / branch | Persisted state | Observation / alert | Ledger / NAV | Evidence |
|---|---|---|---|---|---|---|---|
| Repair quote | `repair_machine` (explicit `Type.Object`: `machineId` required; `conditionGain` 1..100 default 20; `vendor` dealer/yard; `workerId`; `express`) | `machineRepairQuote`, `dealerRepairQuoteCents`, `repairQuoteCents`, `repairNetNavCents` | dealer quote on `realisticResaleValueCents` (leased: condition basis); express x1.5; `conditionGainApplied = min(100, condition+gain)-condition` | `condition`, `outOfService: true`, `readyTick`, `repairTimeDays`, `repairVendor`, `partsStatus`, `workshopJobId`, `repairResumeWorkOrderIds` | result publishes `repairQuote`, `downtimeDays`, `netNavCents` | `postOnceKeyedLedgerEntry` with `repairLedgerOnceKey`; debit `repairs`, credit `cash` (labour) and `inventory` (parts); replay -> `ALREADY_SETTLED` | `source-verified` |
| Downtime maths | `repair_machine` | `repairDowntimeDays`, `repairPartsDelayDays` | base 2 if gain <= 20 else 4; parts delay 0 in stock / 5 peak / 2 otherwise; -1 express, -1 yard; floor 1 | `readyTick` 4 ticks/day | status `readyTick` | — | `source-verified` |
| Yard repair | `repair_machine { vendor: 'yard' }` | handler | requires a stocked `spare-parts` lot (quantity >= 1) else `PARTS_UNAVAILABLE`; requires worker skill >= 0.5 else `INSUFFICIENT_SKILL`; 4 crew-hours (`REPAIR_YARD_LABOUR_HOURS`) accrued to worker or owner; cash = labourCents (half the quote) + parts value | `inventory` decrements the lot | result `labour` block with hours/pay | debit `repairs`; credit `cash` + `inventory` | `source-verified` |
| Express | `repair_machine { express: true }` | handler | +50% quote, -1 day; `partsStatus: 'express'` when parts not in stock | `expressRequested` | result `express:true` | quote includes 1.5x | `source-verified` |
| No double NAV | `repair_machine` | `repairNetNavCents` | `repairValueGainCents - cost`; NAV moves once via condition write | — | `netNavCents` in result | one posting; once-key | `source-verified` |
| Rejection safety | `repair_machine` | handler | `UNKNOWN_MACHINE`, `VALIDATION_ERROR`, `MACHINE_AT_FULL_CONDITION`, `REPAIR_ALREADY_PENDING`, `OPERATOR_EXHAUSTED`, `PARTS_UNAVAILABLE`, `INSUFFICIENT_CASH` return the unchanged `state` | — | actionable codes | — | `source-verified` |

## Stage verdict

**Fully functional (source-verified)** — the repair path is caller-price-proof, prices from the shared valuation authority, and posts cash/inventory/NAV exactly once.
