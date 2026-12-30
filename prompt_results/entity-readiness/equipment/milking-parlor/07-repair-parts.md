# Repair and parts

## Scope

Verify `repairQuoteCents`, `repairDowntimeDays` and `repairToolEntries` yield
2 or 4 days of downtime plus parts delay (0 in stock, 5 at peak, 2 otherwise),
express at 1.5× and yard repair at half cash only with skill ≥0.5 and 4
crew-hours. Check a rejected repair debits nothing, no cow is milked while
downtime is active, and the quote/condition change posts once through the
ledger.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Pass | `repair_machine` is in `repairToolEntries` (domain `machinery`, phase `M/A/E`) with schema `machineId`, `conditionGain`, `vendor`, `workerId`, `express`. Evidence: source-verified. |
| Reachable | Pass | Handler resolves the machine, refuses `MACHINE_AT_FULL_CONDITION`, `REPAIR_ALREADY_PENDING`, `UNKNOWN_MACHINE`, `INSUFFICIENT_CASH`, `INSUFFICIENT_SKILL`, `OPERATOR_EXHAUSTED`, `PARTS_UNAVAILABLE`. Evidence: source-verified. |
| Executed | Pass | `machineRepairQuote` combines `repairDowntimeDays` (base 2 if gain ≤20 else 4, + `repairPartsDelayDays` 0/5/2, −1 express, −1 yard, min 1) and `dealerRepairQuoteCents` (express ×1.5 via `REPAIR_EXPRESS_MULTIPLIER`; yard = half quoted labour + stocked parts). Yard gate requires skill ≥0.5 and consumes 4 crew-hours (`REPAIR_YARD_LABOUR_HOURS`) through `updateWorkerDay`. Evidence: source-verified. |
| Effective | Pass | Repair sets `outOfService: true` and `readyTick = readyTickAfterDays(ticks, days)`; `collect` refuses `MACHINE_OUT_OF_SERVICE` while downtime is active, so no cow is milked. `postOnceKeyedLedgerEntry` with `repairLedgerOnceKey` prevents a replay; a refused repair returns `state` unchanged. Evidence: source-verified. |
| Observable & recoverable | Pass | Each rejection has a code and the observation publishes `readyTick`, `repairTimeDays`, `repairVendor`, `partsStatus`, `enablingTool: 'repair_machine'`. `repairQuote` returned in data. Evidence: source-verified. |
| Settled & durable | Pass | One `repairs` debit (total parts+labour) and one `cash` credit (labour) plus an `inventory` credit when yard parts are consumed; the quote is computed from the machine's current NAV basis (`dealerRepairQuoteCents`), condition and resale recomputed via `repairMachine`/`withRecomputedResale`. Evidence: source-verified. |
| Repeatable | Pass (source) | `ALREADY_SETTLED`, `REPAIR_ALREADY_PENDING` guard duplicates. Evidence: source-verified. |

## Trace

`repair_machine` → `machineRepairQuote` → `postOnceKeyedLedgerEntry` →
`state.machinery.machines[i]` = repaired (condition + gain, resale recomputed,
`outOfService`, `readyTick`, `repairResumeWorkOrderIds`) → `state.ledger` /
`finance.cashCents` → Night completion pass resumes work orders after
`readyTick`. Collect refuses while `outOfService`.

## Verdict

**Fully functional** (source-verified). No finding specific to this stage.

## Notes

- The published full-condition quote is returned for audit only; the charged
  quote is the NAV-consistent `machineRepairQuote.totalCents`, as documented in
  the tool response.
- `repairPartsDelayDays` returns 0 (stocked), 5 (peak season days 110–150 and
  270–310), 2 otherwise; express applies the 1.5× multiplier.

