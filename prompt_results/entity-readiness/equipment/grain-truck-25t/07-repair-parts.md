# 7. Repair and parts

## Scope

`repair_machine` through `repairQuoteCents` / `repairNetNavCents`; downtime 2 or 4 days +
parts delay (0 in stock / 5 peak / 2 else), −1 express, −1 yard, floor 1 day; express 1.5×;
yard repair at half the cash quote needing a spare-parts lot + a worker of skill ≥ 0.5 for
4 crew-hours; NAV debits the true cost once.

## Evidence matrix

| Stage gate | Public tool / symbol | Exact source | Handler | State mutation | Observation / ledger | Evidence |
|---|---|---|---|---|---|---|
| Repair tool | `repair_machine` (`machinery-repair.ts:57`) | `machineId`, `conditionGain` (1..100, default 20), `vendor`, `workerId`, `express` | `repairToolEntries` | condition gain, `outOfService`, `readyTick` | `repairQuote`, `netNavCents`, `downtimeDays` | source-verified |
| Quote | `machinery.ts#repairQuoteCents` | `base = round(resale × gain / 100)`, express ×1.5 | `machineRepairQuote` | — | `valueGainCents` | source-verified |
| NAV | `machinery.ts#repairNetNavCents` | `valueGain − cost` | handler | — | returned `netNavCents` | source-verified |
| Downtime | `machinery.ts#repairDowntimeDays` | `base 2 (≤20 gain) or 4`, `+ repairPartsDelayDays (0/5/2)`, `− express`, `− yard`, `max(1, …)` | handler | `readyTick = readyTickAfterDays(ticks, days)` | `repairTimeDays` | source-verified |
| Express | `REPAIR_EXPRESS_MULTIPLIER = 1.5` | `express` arg | handler | cost ×1.5 | — | source-verified |
| Yard path | `machinery-repair.ts` | `vendor: 'yard'`: consumes 1 `spare-parts` lot, `labour = round(quote/2)`, `skill >= 0.5`, 4 crew-hours, `partsStatus: 'in_stock'` | handler | inventory decremented; worker `updateWorkerDay(4h)` | `PARTS_UNAVAILABLE` / `INSUFFICIENT_SKILL` / `OPERATOR_EXHAUSTED` | source-verified |
| Once-only | `repairLedgerOnceKey` + `postOnceKeyedLedgerEntry` | settlement key `WS-R-<machine>-<tick>:<condition>:<gain>` | handler | `repairs` debit; `cash`/`inventory` credit | `ALREADY_SETTLED` on replay | source-verified |

## Trace

- The handler computes `conditionGainApplied`, rejects a full-condition machine
  (`MACHINE_AT_FULL_CONDITION`) and a pending repair (`REPAIR_ALREADY_PENDING`), then builds
  one `machineRepairQuote` (the single quote record): `partsCents + labourCents = totalCents`
  is the `repairs` debit. `vendor: 'dealer'` charges `costCents = quote.labourCents` and
  leaves parts as 0; `vendor: 'yard'` charges half the quoted labour plus the booked
  `spare-parts` lot value and consumes one unit of the kit.
- `repairDowntimeDays` implements the exact formula and is floored at 1. The persisted
  `readyTick`, `repairVendor`, `partsStatus` and `repairResumeWorkOrderIds` let the Night
  completion pass resume exactly the paused orders.
- `repairNetNavCents` is returned as `netNavCents`, and the ledger is written through the
  once-keyed helper so a retried call cannot double-post or double-consume parts.

## Status

- Evidence: `source-verified`; runtime not probed.
- Outcome: **Fully functional** for repair/downtime/parts/NAV (source). No open finding in
  this stage.

