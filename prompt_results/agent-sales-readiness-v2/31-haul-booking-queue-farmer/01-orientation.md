# Stage 1 — Orientation

**Question:** do observation and market reads expose slot availability, queue depth and freight before booking?

## The loop as designed

The design docs say the elevator path is a real, state-derived market: each ranked buyer has its own receiving key and band from `src/farmbench/catalog/data/grain-handling/receiving.json`, `get_elevator_matrix` ranks them and shows free capacity, and the elevator observation shows slots, queue cost and freight (`lat.md/marketing-channels.md#Elevator and freight`; `lat.md/marketing-labor` cross-links in `lat.md/machinery-labor.md#Fuel and logistics`). The agent is supposed to be able to answer "where can I deliver today, what will it cost, and how long will I wait?" before committing a booking.

## What works

- **source-verified** `src/farmbench/engine/observe-views.ts#buildSalesObservationSlices` publishes `sales.saleableLots` (lot id, quantity, unit, grade, base quote, grade discount, buyer multiplier, authoritative `spotQuoteCentsPerUnit`, moisture, mycotoxin risk, dockage, traceability, `enablingTool: sell_spot`) and `sales.elevator` (per-slot `bookedUnits`/`farmBookedUnits`/`availableUnits`, `operatingHoursPerDay`, `deliverySlots`, `handlingCentsPerBu`, `freightCentsPerKm`, `queueCostCentsPerHour`, `enablingTool: get_elevator_slots`). A text-only agent can see the price, grade and the existence of a queue before acting.
- **source-verified** `src/farmbench/tools/registry/logistics.ts#getElevatorMatrix` (registered in `logisticsToolEntries`) calls `rankHaulDestinations`, prints per-buyer `netRevenueCents`, premium/basis/discount/drying/transport/queue rows, `settlementCents` and `ticketLines`, and lists every receiving band with a remaining figure. Its `enablingTool` is the tool itself; no second price authority is created.
- **source-verified** `src/farmbench/tools/registry/foundation.ts#foundationToolEntries` registers `get_elevator_slots`, backed by `elevatorSlotReport` over the persisted competitor arena.
- **source-verified** `src/farmbench/engine/buyer-standing.ts#getBuyerStanding` feeds the observation's `buyerStanding` slice (score, band, price/terms multipliers, delivery standing, blacklist cause, `enablingTool: get_market_standing`) and `src/farmbench/tools/registry/market-channels.ts#get_market_standing` is a registered read of the raw standing seam.

## What is broken or missing

- **probe-verified (P1) / source-verified** The readouts disagree about effective capacity. `get_elevator_matrix` reports `remainingCapacityBu` from `remainingReceivingBu` → `receivingCapacityBu - bookedDeliveryBu`, which **does not subtract NPC bookings**; `schedule_delivery` does subtract `competitorQueueBuForDay`. On seed 1 the matrix says `elevator: remainingBu 5000` and `processor: 8000`, while `schedule_delivery` rejects 100 bu at `elevator` (`SLOT_FULL`) and accepts only 3,000 bu at `processor`. The agent is steered into a refusal.
- **source-verified** `get_elevator_slots` reports one *shared* arena slot (`capacityUnits` 5,000, `availableUnits 0`) and no per-buyer band, while `receivingDestinationCapacities` reports per-buyer bands. Neither readout shows the number the booking gate uses: `band − NPC bookings`.
- **source-verified** `rankHaulDestinations` only considers catalog channels (`context.catalog.markets.channels`), so `processor`, `feed_mill` and the plain `elevator` receiving keys can never appear in the ranked board even though `schedule_delivery` accepts them. The only large-capacity buyer is therefore invisible on the ranking readout.
- **source-verified** `queueDays` in the elevator slice is `max(slot.day − clock.day)`, a calendar span to the oldest slot, not a queue length or wait estimate; it is labelled as a queue.
- **source-verified** `get_elevator_matrix` reports `discountCents` per buyer but `elevatorBuyerAlternatives` deliberately excludes it from `netRevenueCents`; no outlet ever charges the moisture discount, so the number is display-only.

## Fix

1. Make `remainingReceivingBu` subtract the same `competitorQueueBuForDay` the booking gate uses (or add a separate `effectiveRemainingBu` and print both), so the matrix cannot advertise capacity the gate refuses.
2. Publish per-destination bands in `get_elevator_slots`, including NPC booked and farm booked, and stop describing one shared slot as the whole queue.
3. Include every `receiving.json` key (or explicitly mark non-channel buyers as "bookable but not rankable") in `rankHaulDestinations`.
4. Rename `queueDays` to `daysToOldestSlot` or derive a real wait from `unifiedReceivingQueue`.
