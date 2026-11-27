# Stage 2 — Daily cap

The agent deliberately overbooks a day and expects the excess to be rejected. **Ready:** `ELEVATOR_DAILY_BU_CAP` is the single 5,000 bu/day limit and both booking and haul reading paths enforce it against one canonical receiving key, so booking five thousand bushels succeeds and the next bushel is refused.

## What works

- `ELEVATOR_DAILY_BU_CAP = 5000` (`src/farmbench/tools/registry/logistics.ts:82`) is checked in `schedule_delivery` (`:753-780`), which returns `SLOT_FULL` with `booked`, `capacityBu` and a scanned `nextAvailableDay`, and in `scheduleHaulBooking` (`:355-368`).
- `haul_load` requires a covering booking: `bookedDeliveryBu` (`:581-586`) is compared to the bushels and an uncovered load returns `SLOT_REQUIRED` naming `schedule_delivery` (`:587-599`).
- `bookedDeliveryBu` canonicalizes the destination before filtering `state.scheduled` (`:269-285`), and `canonicalDeliveryDest` maps `spot_elevator`/`coop_contract`/`processor`/`feed_mill`/`food_hub`/`direct_csa` to `elevator` (`:108-120`), so several buyer labels cannot each claim a fresh 5,000 bu into the same lot.

## What is broken or missing for an AI agent

- The cap is enforced against *calendar day + canonical key*, not against the physical elevator's 5,000 bu receiving capacity across all pending days; the deferral gate at settlement (`logistics.ts:927-939`) is only reachable when `queuedBu` exceeds the 5,000 bu daily unloading capacity (`src/farmbench/engine/elevator.ts:39-41`), which a well-formed single-day booking cannot do (see F-03 in stage 4).
- No read tool exposes remaining slots, so the agent discovers `SLOT_FULL` only by attempting the overbook (stage 1, F-02).

## How to fix

1. Keep the canonical key, but publish `remainingBu` in the observation slice so the overbooking probe can be predicted rather than guessed.
2. Add a seeded integration test asserting that a second 5,000 bu booking under a *different* catalog buyer id on the same day returns `SLOT_FULL` (the canonicalization already makes this true; lock it in).

## Evidence

Source-verified: `logistics.ts:82,108-120,269-285,355-368,581-599,753-780`; receiving capacity `elevator.ts:39-41`. Fixed-seed probe unavailable (F-09). [[lat.md/marketing-channels#Elevator and freight]] [[lat.md/tool-domains#Registry groups]]
