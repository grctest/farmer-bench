# Stage 4 — Slots

Question: does `processorDeliverySlots` actually constrain how many deliveries can be booked?

## What works

- **source-verified** `processorDeliverySlots` sorts pending entries by ready day, priority, welfare and id, and assigns each to the earliest day within a 7-day horizon with `usedToday + head <= dailyCapacityHead` (`src/farmbench/engine/livestock-processing.ts:807-870`).
- **source-verified** `send_to_processing` calls it with the herd's own entry and the remaining capacity `dailyCapacityHead - usedToday` (`markets.ts:1550-1575`), and refuses `NO_DELIVERY_SLOT` if the requested pickup day is not the assigned day.
- **source-verified** `processorDeliveryAcceptance` re-checks the persisted slot ledger (`bookedHead + requestedHead > dailyCapacityHead` → `'processor capacity booked'`, `livestock-processing.ts:987-1000`), and the slot usage is keyed by `processorSlotLedgerKey` so a retry cannot double-book (`lat.md/finance.md:89`).
- **source-verified** The queue read exposes remaining capacity (`get_processor_queue`).

## What is broken

- **source-verified** The plan is computed for a single entry at the tool call, so concurrency across herds relies on the persisted booked-head check rather than a reservation in the plan itself (the second check closes the gap).
- **source-verified** The horizon is 7 days; a requested pickup beyond it falls to `NO_DELIVERY_SLOT` with no explicit "horizon" reason.

Fix: report the horizon in the refusal and reserve the slot atomically with the scheduled item.
