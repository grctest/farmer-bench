# Stage 3 — Delays

After a miss, is the pickup rescheduled and does the delay settle?

## What works

- **The item is rescheduled, not dropped.** On a miss the Night block sets `dueYearIndex`/`dueDay` from `rescheduledOrdinal = dueOrdinal + 3` (`src/farmbench/engine/livestock.ts`), so the receivable moves three days later and remains in `state.scheduled`.
- **The delay is observable and idempotent.** A `PROCESSOR_PICKUP_MISSED` notice is emitted with a `uniqueNoticeId` keyed by item, year and day, so it cannot duplicate. It reports the reason and the payment cut.
- **The delayed receivable still settles.** `settleDueProcessing` collects `kind: 'processing'` items whose due ordinal is `<=` now and posts cash against `receivables` (`src/farmbench/engine/market-system.ts#settleDueProcessing`). Because the `livestock` system (order 39) runs before `markets` (order 44) in `CANONICAL_SYSTEM_ORDER` (`src/farmbench/engine/tick.ts`), the reschedule happens before settlement on the same night, so a missed item is not paid in full that night. This ordering is correct and important.
- **Misses carry a reputation consequence.** `pickupMisses` triggers `adjustReputation` on the next state (`src/farmbench/engine/livestock.ts`).

## What is broken or missing for an AI agent

- **Delay is a fixed three days regardless of weather or reason.** There is no re-derivation from the weather that caused the miss, and a forced severe-weather miss is treated identically to a capacity miss. (Low.)
- **No pre-emptive reschedule action.** The agent cannot move a booked pickup before the due day to dodge a forecast heat/rain event; the only way to change timing is to choose a different `pickupDay` at sale time (`processorPickupFromSale`, `src/farmbench/engine/livestock-processing.ts`) or accept the miss. This is the prompt's known remaining caveat and matches the code. (Medium.)
- **The delay is not surfaced as an alert with an enabling tool.** It is a notice plus the `processorPickupDue` field; there is no `PREDATION`-style alert object naming an action.

## Key references

- `lat.md/events-markets.md#Markets and prices`
- `src/farmbench/engine/livestock.ts` (reschedule block)
- `src/farmbench/engine/market-system.ts#settleDueProcessing`, `#settleProcessingItems`
- `src/farmbench/engine/tick.ts#CANONICAL_SYSTEM_ORDER`
- `src/farmbench/engine/livestock-processing.ts#processorPickupFromSale`
