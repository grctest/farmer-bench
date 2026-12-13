# Stage 1 - Orientation

**Question:** do observation and market reads expose slot availability, queue depth and freight before booking?

## What works (source-verified)

- The observation elevator slice is built when the competitor arena has slots (`src/farmbench/engine/observe-views.ts:1497-1532`): per-slot `capacityUnits`, `bookedUnits`, `farmBookedUnits`, `availableUnits`, arena totals, `queueDays`, operating hours, receiving slots, handling cents/bu, freight cents/km and queue cost/hour, with `enablingTool: 'get_elevator_slots'`.
- `get_elevator_slots` (`src/farmbench/tools/registry/foundation.ts:220-229`, report at `:994-1013`) reports the seven-day arena slots, capacity, booked and available units.
- `get_elevator_matrix` (`src/farmbench/tools/registry/logistics.ts:798-946`) ranks buyers by net revenue and prints each buyer's `remainingCapacityBu`, queue wait, idle cost, premium/basis, transport cost and a ticket preview.
- Freight is quoted before booking in the observation, the matrix and the haul result (`logistics.ts:1097-1109`, `:1284-1285`).
- A `settle_elevator` opportunity with `enablingTool: 'haul_load'` appears once grain is at the elevator (`src/farmbench/engine/profit-opportunities.ts:329-337`).

## What is broken or missing for an agent

### G31-01 - Three different "remaining capacity" numbers

- `remainingReceivingBu` is `capacity(dest) - bookedDeliveryBu(dest, today)` (`logistics.ts:154-169`) - it **ignores NPC arena occupancy and the arena's farm reservation**.
- `get_elevator_slots` reports `capacityUnits - bookedUnits` (`foundation.ts:998-1011`) - it **ignores `farmBookedUnits`**.
- The observation slice reports per-slot `availableUnits = capacity - booked - farmBooked` (`observe-views.ts:1508-1521`) - the only readout that includes both.
- The booking gate uses `farmBookedBu + npcBookedBu + bushels <= capacityBu` (`logistics.ts:1354-1357`), so it is closest to the observation but also charges the one shared NPC figure against **each** buyer's separate receiving band (the arena has one 5,000-unit shared capacity, `src/farmbench/engine/competitor-arena.ts:23`, `:121-146`).

**Why it matters:** an agent that reads the matrix can see room that `schedule_delivery` then rejects with `SLOT_FULL`, or vice versa. With the shipped competitor percentages (35+20+55+10 = 120%), the arena can report the full 5,000 booked; at a 5,000-bu band that leaves zero farm allowance. The checked-in test `tests/unit/contractmarket-fixes-elevator-slots.test.ts:59-86` expects a 100-bu booking to succeed against the same arena, so the loaded arena and this arithmetic cannot both be as read; **runtime was not re-probed** to resolve it.

**Fix:** one slot-availability authority: compute `remaining = capacity - farmBooked - npcBooked` in `remainingReceivingBu`, `receivingDestinationCapacities`, `get_elevator_slots` and the observation slice, and decide explicitly whether NPC occupancy is per buyer or shared.

## Evidence

- Source symbols: `remainingReceivingBu`, `receivingDestinationCapacities`, `elevatorSlotReport`, `competitorQueueBuForDay`, `rankHaulDestinations`.
- Live-caller chain: `schedule_delivery` (`logistics.ts:1303`) -> `receivingCapacityBu` (`:1356`) -> `competitorQueueBuForDay` (`:1355`); matrix -> `remainingReceivingBu` (`:912-940`).
- No dispatcher probe was run; the disagreement is read from the four code paths.
