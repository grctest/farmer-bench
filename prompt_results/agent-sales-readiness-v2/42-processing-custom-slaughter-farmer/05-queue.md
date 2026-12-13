# Stage 5 - Queue

Is `get_processor_queue` observable and does queue depth change when a load is
sent?

## What works

- `get_processor_queue` is a registered read-only tool
  (`src/farmbench/tools/registry/markets.ts:2058-2066`, phase `*`).
- It reads live state through `processorCapacityForState`
  (`src/farmbench/tools/livestock/registry-livestock-depth.ts:104-107`), runs
  the same `processorDeliverySlots` planner over current herds (`:116-135`) and
  returns capacity, used, remaining, basis, plan and overflow.
- `usedToday` changes after a send because `send_to_processing` increments
  `processorDeliveryUsage` for the day (`markets.ts:1898-1904`), so
  `remainingToday` changes on the same day.

## What is broken or missing

- **It is a hypothetical plan, not the queue.** Entries are every current herd
  with `readyDay = today` (`registry-livestock-depth.ts:117-129`); the tool does
  not read scheduled `processing` items or the slot ledger, so an agent cannot
  see pending deliveries, their pickup days or their amounts.
- **It mixes all species and herds into one plan** with no processor id
  argument, while the send path keys the slot ledger by processor id
  (`markets.ts:1714-1720`).
- **After a send, the sent animals disappear from the plan** instead of
  appearing as a queued delivery, so the "queue depth" can go down when work is
  added.
- **`horizonDays` is not validated** (`numberArg` only, `:132`); the planner
  throws on an invalid horizon (`livestock-processing.ts:822-825`), which the
  read does not catch.

## How to fix

1. Build the queue from `state.scheduled` `processing` items plus
   `processorSlotLedger`, joining herd/species and amount.
2. Accept a `processorId` argument.
3. Keep the planner output as a separate `projection` field.
4. Validate `horizonDays` with the same guard the planner uses.
