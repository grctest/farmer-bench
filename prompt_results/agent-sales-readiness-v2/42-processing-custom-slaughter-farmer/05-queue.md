# Stage 5 — Queue

Question: is `get_processor_queue` observable and does queue depth change when a load is sent?

## What works

- **source-verified** `get_processor_queue` (`src/farmbench/tools/registry/markets.ts:2089-2097`) delegates to `manageProcessorQueue` in `registry-livestock-depth.ts`, which reads persisted processor bookings/slots and the pending queue entries from state.
- **source-verified** Sending a load appends a `processing` scheduled item and consumes slot capacity, so the next queue read reflects the new booked head (`processorBookedHead`, used at `markets.ts:1715-1725`).
- **source-verified** The queue read is state-backed (no separate counter), so it cannot drift from the booking.

## What is missing for an agent

- **source-verified** The queue read does not show the per-herd entries waiting (ready day, priority, welfare) that `processorDeliverySlots` sorts; it shows remaining capacity rather than the queue composition.
- **source-verified** There is no cancellation tool for a booked processing delivery; the scheduled item settles when due.

Fix: publish the pending entries and allow cancelling a processing booking before its slot.
