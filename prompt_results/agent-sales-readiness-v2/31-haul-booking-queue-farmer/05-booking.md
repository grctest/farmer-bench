# Stage 5 — Booking

Question: do `schedule_delivery` and `haul_load` mutate state and move grain toward a payable ticket?

## What works

- **source-verified** `schedule_delivery` (`logistics.ts:1298-1405`) validates the destination, phase slot window, capacity, optional truck/machine, then persists a `delivery` scheduled item with id, due day/year, quantity, product/unit and `rankedBuyerId`. It refuses `OUT_OF_HOURS`, `SLOT_FULL`, `UNKNOWN_MACHINE` and invalid days.
- **source-verified** `haul_load` (`logistics.ts:947-1297`) reserves lot quantity for a pending haul, checks capacity and truck gates, creates/activates a haul work order, and on completion settles through the elevator ticket path (`buildSettlementTicket` at `:874` for the settlement branch), posting cash.
- **source-verified** `bookedDeliveryBu` is the shared capacity ledger for both tools.

## What is broken

- **source-verified** `haul_load` does not require a prior booking: `coveringBooking` is optional and the destination falls back to the ranking (`logistics.ts:1040-1060`). The booking is therefore a capacity reservation for `schedule_delivery`, not a prerequisite for moving grain; an agent can haul without ever booking.
- **source-verified** `schedule_delivery` alone does not move grain or post cash; it only reserves capacity and a slot.

Fix: for the queued workflow, require a same-destination booking before `haul_load` settles (or disclose that the booking is optional and only reserves capacity).
