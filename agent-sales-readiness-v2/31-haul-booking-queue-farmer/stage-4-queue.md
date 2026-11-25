# Stage 4 — Queue

The agent expects queue wait to be real, to delay settlement when a buyer is busy, and to change the cash it receives. **Partly ready:** current source computes a genuine wait, now includes competitor occupancy, and posts idle cost to cash at settlement; but a clean single-day booking cannot defer, and the wait is derived from the same bookings the haul consumes.

## What works

- `elevatorQueueThroughput` (`src/farmbench/engine/elevator.ts:429-466`) allocates 500 bu/h × 10 h = 5,000 bu/day (`:39-41`) between a backlog and the offered load, returning `deferredOfferedBu` and `queueWaitHours`; it is live through `elevatorQueueCost` (`elevator.ts:139-160`) and `elevatorBuyerAlternatives` (`:508-514`).
- `unifiedReceivingQueue` (`src/farmbench/tools/registry/logistics.ts:287-313`) combines the farm's bookings with `competitorQueueBuForDay` (`:135-143`), which reads `state.competitors.elevatorSlots`; this now feeds both ranking (`:211,224-257`) and settlement (`:918-925`).
- `settle_elevator` charges a real `Elevator queue idle` ledger entry (marketing debit / cash credit) for `receiving.idleCostCents` (`logistics.ts:1210-1230`), and returns `DELIVERY_DEFERRED` when the queue defers the offered load (`:927-939`). [[lat.md/finance#Ledger]]

## What is broken or missing for an AI agent

- For a single well-formed booking of 5,000 bu, `haul_load` consumes the booking (`logistics.ts:615-639`) and `settle_elevator` recomputes the queue from what remains (`:918-924`), so `queuedBu` is normally 0: `deferredOfferedBu` stays 0 and no idle cost is charged. The "queue delays settlement" contract is only reachable when NPC arena occupancy is present.
- `state.competitors` is populated only when a run config is explicit or `options.competitors === true` (`src/farmbench/engine/facade.ts:157-168`), and `bookedUnits` is a fixed 40% constant (`src/farmbench/engine/competitor-arena.ts:21-23,98-108`), so occupancy is a static step, not behaviour-derived.
- No queue backlog is persisted as a state field; it is recomputed from `state.scheduled` and arena slots on each call.

## How to fix

1. Persist a per-destination per-day receiving backlog on the state seam, feed it from `schedule_delivery`/arena slots, and consume it once in `haul_load`/`settle_elevator` so a busy buyer genuinely defers a ticket.
2. Make `competitorQueueBuForDay` use behaviour-derived booked units and make the arena opt-in discoverable from observation.
3. Add a seeded overbooked-queue test asserting `DELIVERY_DEFERRED`, a positive `queueCostCents` and a lower terminal cash.

## Evidence

Source-verified: `elevator.ts:39-43,139-160,429-466,508-514`; `logistics.ts:135-143,211,287-313,615-639,918-939,1210-1230`; `facade.ts:157-168`; `competitor-arena.ts:21-23,98-108`. Fixed-seed probe unavailable (F-09). [[lat.md/machinery-labor#Fuel and logistics]]
