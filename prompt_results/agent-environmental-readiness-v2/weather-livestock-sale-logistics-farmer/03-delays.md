# 3. Delays

## Scope

Missed pickups, rescheduling, and timing settlement.

## Mechanism (source-verified)

- **Reschedule.** `src/farmbench/engine/livestock.ts`, lines 730–785:
  on a miss, `rescheduledOrdinal = dueOrdinal + 3`; the item keeps its id and
  `productId`/`quantity`, increments `pickupMissCount`, and carries the remaining
  receivable. Due year/day is re-derived from the ordinal, so a day-365 pickup rolls
  cleanly into the next year. A `PROCESSOR_PICKUP_MISSED` notice (with reason,
  effective cut, cumulative write-off) is emitted once per item/day.
- **No repeated cut.** `src/farmbench/engine/livestock-health.ts#processorPickupPenaltyPct`
  (lines 469–474) returns the penalty only on the first miss; later misses on the
  same item only add another 3-day delay. The reschedule still re-draws the seeded
  outcome on the new day.
- **Settlement.** `src/farmbench/engine/market-system.ts#settleDueProcessing`
  (lines 1150–1160) selects `kind === 'processing'` items whose due date is `<= now`
  and hands them to `settleProcessingItems` (lines 1162–1255):
  - writes the cut off once under
    `PROCESSING-MISSED-PICKUP:${item.id}:${pickupMissCount}` (debit `losses`, credit
    `receivables`);
  - settles the reduced amount under `PROCESSING-PAYMENT:${item.id}` (debit `cash`,
    credit `receivables`);
  - removes the scheduled row;
  - stamps the source herd's `lastPickupYearIndex` / `lastPickupDay` and clears
    `pickupMisses` on a clean pickup.
- `get_herd_status` publishes the pending delay in `processorPickupDue`
  (`pickupMissCount`, `missedPickupCents`) and the herd observation carries
  `processorPickupRisk`.

## Runtime probes

- `seed1`, day-101 `send_to_processing` with pickup day 102 (a 37.4 mm rain day):
  after the day-102 Night tick the item was `dueDay: 105`, `pickupMissCount: 1`,
  `missedPickupCents: 150`, `amountCents: 602` (from 752), with one
  `PROCESSOR_PICKUP_MISSED` notice.
- The settled write-off and one-time posting are covered by the passing test
  `tests/unit/engine/processing-pickup-writeoff.test.ts` (cut booked against `losses`
  once; replay cannot double-post; a second miss posts under its own key).

## What is broken or missing for an agent

1. **No pre-emptive reschedule or cancel (Medium, F-03).** There is no tool and no
   handler branch that can move or cancel a `kind: 'processing'` scheduled item after
   it is booked. The only way to dodge a forecast storm is to have chosen the right
   `pickupDay` at sale time. An `agent` cannot respond to `get_weather_forecast` or
   `processorPickupRisk` once the truck is booked.
2. **Settlement timing is late relative to the miss.** The delay is visible on the
   notice only after the due day's Night tick; there is no "in transit / at risk"
   state between booking and the due date. Combined with F-01 (risk reads 0 beyond
   7 days) the agent receives no early warning for a 14-day booking.
3. **Repeated misses have no cap.** If the rescheduled day is also stormy, the same
   item can be pushed repeatedly (+3 days each) with no additional discount. On the
   current weather this is bounded in practice, but a heat/rain spell can chain
   delays.

## Verdict

- Outcome: **partial** — the delay and timing settlement are real and ledger-correct,
  but the agent cannot act on a forecast to avoid the delay.
- Evidence: `source-verified` + `runtime-probed`.
