# Stage 2 — Daily cap

Question: is `ELEVATOR_DAILY_BU_CAP` enforced by both `schedule_delivery` and `haul_load`, rejecting
overbooking?

## What works

- **source-verified** `ELEVATOR_DAILY_BU_CAP` is 5,000 bu/day (`src/farmbench/tools/registry/logistics.ts:113`) and is the fallback capacity when a destination has no published band (`receivingCapacityBu`, `:135-144`).
- **source-verified** The real per-buyer bands come from `receiving.json` (`BUYER_RECEIVING_CAPACITY_BU`, `:125-132`), so the constant is not the only limit.
- **source-verified** `schedule_delivery` refuses with `SLOT_FULL` when
  `booked + npcBooked + bushels > capacityBu`, and suggests `nextAvailableDay` by scanning the next 8 days (`logistics.ts:1338-1379`).
- **source-verified** `haul_load` performs the same capacity check on the haul's destination and returns `SLOT_FULL` with the same fields (`logistics.ts:1036-1100`).
- **source-verified** Both use `bookedDeliveryBu(state, dest, day, year)` and
  `competitorQueueBuForDay`, so farm and NPC bookings share one ledger of capacity.

## What is broken

- **source-verified** The checks are not atomic across a multi-truck plan: each call sees committed bookings, so it is safe, but two loads booked to the same destination in one phase can both pass if the first is not yet persisted by the caller. Within the dispatcher each call persists, so this is a caller-level caveat.

No overbooking path found inside the tools.
