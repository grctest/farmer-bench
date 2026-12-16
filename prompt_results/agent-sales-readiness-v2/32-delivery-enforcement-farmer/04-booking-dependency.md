# Stage 4 — Booking dependency

Question: when required, does the sale refuse to settle until a logistics booking and haul exist?

## What works

- **source-verified** With enforcement active, `sell_spot` refuses unless the lot is already at the elevator/destination or the caller asks to schedule a haul (`markets-tool-sell-spot.ts:338-360`).
- **source-verified** `scheduleHaulBooking` (the booking path) validates the destination, the delivery phase window and the per-destination remaining capacity, including NPC occupancy, and persists a `delivery` item (`logistics.ts:660-740`).
- **source-verified** `haul_load` reserves the lot quantity for a pending haul and refuses if part of the lot is committed (`logistics.ts:1000-1030`), then settles through the elevator ticket path.
- **source-verified** `settle_elevator` is the delivered-lot settlement that consumes the lot and posts cash; it is the path the DELIVERY_REQUIRED reason names.

## What is broken

- **source-verified** The `scheduleHaul` branch only books; the agent must then call `haul_load`/`settle_elevator`, and nothing in the sale result says the booking is unconsumed. A booking can sit unfulfilled and later trigger a missed-window standing hit.
- **source-verified** The "delivered" test is `preflightLot.storageStructureId === 'elevator' || === deliveryDest` (`:338-341`), so a lot already stored at a destination skips delivery even if no truck moved it this season.

Fix: return the booking id and next tool in the DELIVERY_SCHEDULED payload, and base "delivered" on this season's haul record rather than storage location.
