# Stage 3 - Delays

Missed pickups, rescheduling, and timing settlement.

## What works

- A missed pickup is rescheduled automatically three days later and its
  `amountCents` is cut by the penalty (`livestock.ts:700-725`):
  `reducedAmount = round(amount * (1 - penaltyPct / 100))`, then
  `dueYearIndex`/`dueDay` roll through the absolute ordinal.
- A `PROCESSOR_PICKUP_MISSED` notice is posted with the reason and the cut
  (`livestock.ts:708-718`), and the rescheduled item is settled on its new due
  Night by `settleProcessingItems` (`market-system.ts:1152-1190`).
- The pickup day is validated as a safe integer and booked through
  `processorPickupFromSale`, which rolls the day into the next year
  (`livestock-processing.ts:488-520`).

## What is broken or missing

1. **No pre-emptive reschedule or cancel.** `pickupDay` is fixed when the sale
   is booked; a grep of `tools/` finds no reschedule/cancel for a processing
   item, and the lifecycle guide only lists booking
   (`lifecycle-verbs.ts:83-95`). The agent sees the risk band but cannot act on
   it - the timing edge is decided blind at booking time. Severity: Medium.
2. **`pickupDay` cannot cross the year boundary at booking.** The handler
   rejects `pickupDay < state.clock.day` (`registry-livestock-sales.ts:555-566`)
   even though `processorPickupFromSale` already rolls the requested day into
   the next year. On day 350 the agent cannot book day 10 of next year.
   Severity: Low.
3. **No cost of waiting.** Head is removed at booking (`removeHeadAndValue`,
   `registry-livestock-sales.ts:1470-1490`), so a delayed pickup carries no
   feed, weight-shrink or welfare cost - only the percentage cut. The delay is
   not a real holding cost.
4. **The miss notice names no enabling tool.** `PROCESSOR_PICKUP_MISSED` has no
   `enablingTool`, so the agent is not pointed at the channel or reschedule
   surface. Severity: Low.

## Fixes

- Add `manage_livestock`/`sell_product action: reschedule_pickup` accepting a
  scheduled item id and a new absolute day (validated against capacity), and
  optionally a cancel that reverses the receivable and restores head.
- Accept `pickupYearIndex` (default: roll forward when `pickupDay < clock.day`)
  and publish the resolved absolute day.
- Model holding cost (feed/shrink/welfare) while the item waits, or keep head
  on the herd until pickup.
- Add an enabling tool to the miss notice.
