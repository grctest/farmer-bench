# Stage 4 - Slots

Does `processorDeliverySlots` actually constrain how many deliveries can be
booked?

## What works

- `processorDeliverySlots` (`src/farmbench/engine/livestock-processing.ts:806-876`)
  assigns entries to days within a horizon, respecting `dailyCapacityHead`,
  priority and welfare order, and reports accepted/queued/deferred/overflow.
- `send_to_processing` refuses when the requested pickup day is not the
  assigned slot (`src/farmbench/tools/registry/markets.ts:1559-1592`,
  `NO_DELIVERY_SLOT`).
- Daily capacity is herd-scale derived and at least the largest herd
  (`livestock-processing.ts:75-97`), so a single herd delivery always fits.
- `PROCESSOR_CAPACITY_OVERFLOW` is the published overflow code
  (`livestock-processing.ts:56`).

## What is broken or missing

- **Capacity for a requested future day is computed from today's usage.**
  `send_to_processing` calls the planner with
  `dailyCapacityHead: max(0, dailyCapacityHead - usedToday)` and
  `day: state.clock.day` (`markets.ts:1559-1571`), where `usedToday` comes from
  `processorCapacityForState` for the *current* day
  (`livestock-processing.ts:146-176`). Deliveries already booked for the
  future pickup day are not subtracted.
- **The slot ledger records the wrong day.**
  `withProcessorSlotBooking(... state.clock.yearIndex, state.clock.day, headCount)`
  (`markets.ts:1905-1911`) books today, not `slot.slotDay`; the acceptance
  read then checks today's booked head (`:1715-1720`). Two loads can be booked
  into the same future day beyond capacity.
- **Capacity depends on the herd you are sending.** `processorDailyCapacity`
  is 60% of current total herd head (capped at 500, floored at the largest
  herd; `livestock-processing.ts:75-97`). Sending animals reduces `totalHerdHead`,
  so the processor's capacity shrinks after each delivery - the opposite of a
  fixed processor term.
- **The catalog processor id is only used for the standing key and the default
  slot id** (`markets.ts:1399`, `1714`); capacity is not read from the catalog.

## How to fix

1. Compute remaining capacity for `requestedPickupDay` from
   `processorBookedHead(state, processorId, pickupYear, pickupDay)`, not today.
2. Book the slot ledger on `slot.slotDay`.
3. Derive processor capacity from the processor catalog (or a published
   constant), not from the farm's current herd size.
4. Add a regression with two loads booked into the same future day.
