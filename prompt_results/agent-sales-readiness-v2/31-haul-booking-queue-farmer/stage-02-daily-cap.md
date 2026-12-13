# Stage 2 - Daily cap

**Question:** is `ELEVATOR_DAILY_BU_CAP` enforced by both `schedule_delivery` and `haul_load`, rejecting overbooking?

**Answer:** overbooking is rejected at booking, but the named constant is not the authority and `haul_load` never reads it.

## What works (source-verified)

- `ELEVATOR_DAILY_BU_CAP = 5000` is published at `src/farmbench/tools/registry/logistics.ts:111`.
- `schedule_delivery` (`logistics.ts:1303-1410`) rejects when `farmBooked + npcBooked + bushels > capacityBu` and returns `SLOT_FULL` with the booked split, capacity and a `nextAvailableDay` search over the next eight days (`:1354-1387`). A successful booking appends a `delivery` item and mirrors it into the shared arena slot (`:1388-1407`; `withFarmSlotReservation` at `:307-328`).
- `haul_load` (`logistics.ts:952-1302`) requires a same-day booking covering the load (`bookedDeliveryBu(dest) >= bushels`, `:1078-1096`) and consumes it only after the work order is created (`:1155-1176`). Overbooking is therefore rejected indirectly, because no booking above the cap can exist.
- The checked-in test `tests/unit/contractmarket-fixes-elevator-slots.test.ts:88-100` expects a 10,000-bu booking to return `SLOT_FULL` (read, not run).

## What is broken or missing for an agent

### G31-02 - The cap is a fallback, duplicated in three places, and not checked by haul

- `receivingCapacityBu` uses the per-buyer catalog band first and `ELEVATOR_DAILY_BU_CAP` only for a destination without a band (`logistics.ts:120-145`). The catalog bands are 5,000-8,000 bu/day (`src/farmbench/catalog/data/grain-handling/receiving.json`), so the named 5,000 constant is not the real limit for most buyers.
- The competitor arena has its own copy, `ELEVATOR_DAILY_CAPACITY_UNITS = 5_000` (`src/farmbench/engine/competitor-arena.ts:23`), and `receiving.json` a third set. Nothing asserts they agree.
- `haul_load` does not re-check capacity, only the booking (a consumed booking can no longer prove capacity), and it does not check the delivery-slot phase. A doc/agent that treats `ELEVATOR_DAILY_BU_CAP` as "the" limit is misled.

**Fix:** derive one capacity table (the receiving bands, with one named fallback constant) and use it in booking, matrix, observation, arena and haul; or re-run the capacity check at haul against the persisted booking. Add a test that the constants cannot diverge.

## Evidence

- Source symbols: `ELEVATOR_DAILY_BU_CAP`, `receivingCapacityBu`, `BUYER_RECEIVING_CAPACITY_BU`, `competitorQueueBuForDay`, `bookedDeliveryBu`.
- Live-caller chain: `schedule_delivery` (`logistics.ts:1303`) -> capacity gate (`:1354-1387`) -> scheduled item (`:1388-1407`); `haul_load` (`:952`) -> booking gate (`:1078-1096`).
- No dispatcher probe was run.
