# Stage 3 — Free capacity

## Scope

`remainingReceivingBu` reports the same free space the handler enforces at delivery.

## Verdict

**Partially functional (source-verified).**

- `remainingReceivingBu` (`src/farmbench/tools/registry/logistics.ts:160-177`) computes
  `capacity - bookedDeliveryBu(dest, clock.day, yearIndex) - competitorQueueBuForDay(state, clock.day, dest)`.
  That matches the booking gate in `schedule_delivery` (`already + npcBooked + bushels > capacityBu`,
  lines 1418-1447) and the gate in `scheduleHaulBooking` (`lines 732-744`).
- For `feed_mill`, `receivingCapacityBu` returns 6000 (from the catalog) and
  `competitorQueueBuForDay(..., 'feed_mill')` returns 0 by design: the competitor arena models one
  shared elevator receiving band, not the independent buyer bands
  (`logistics.ts:295-327`).
- **L-02 does not reproduce.** The prior caveat that `remainingReceivingBu` omits rival occupancy
  is stale: current source subtracts rival occupancy for the shared-elevator keys. It remains
  true that `feed_mill` has no rival occupancy in the arena model (by design).
- **FM-02 (Medium):** capacity is reservation-only. `haul_load` deletes the delivery booking when
  the haul is scheduled (`lines 1213-1230`), so the same day's delivered bushels no longer count;
  `remainingReceivingBu('feed_mill')` returns to 6000, and a second same-day booking can exceed the
  6,000 bu/day band.
- **FM-03 (Medium):** `unifiedReceivingQueue` (`lines 598-622`) calls
  `competitorQueueBuForDay(state, state.clock.day)` without `dest` and uses shared-elevator queue
  constants, so a feed-mill haul is quoted the shared elevator's NPC backlog and 5,000 bu/day
  unloading capacity even though the booking gate gives feed_mill zero NPC occupancy.

## Evidence matrix

| Item | Evidence |
|---|---|
| Public tool | `get_elevator_matrix` (`receivingDestinations`, `remainingCapacityBu`), `schedule_delivery` |
| Handler | `remainingReceivingBu` (`logistics.ts:160`), `receivingDestinationCapacities` (`logistics.ts:186`), `schedule_delivery` invoke (`logistics.ts:1371`) |
| Mutation | none (read); booking adds a `delivery` row; `haul_load` consumes it |
| Night caller | `applyDeliveryWindowMisses` (`market-system.ts:1049`) removes an unfulfilled booking and posts the 8c/bu penalty once |
| Observation | `get_elevator_matrix` returns `receivingDestinations` for all seven catalog keys including `feed_mill` with `remainingBu` |
| Ledger effect | none for the read; missed booking posts cash penalty in `applyDeliveryWindowMisses` |
| Exact source symbol | `remainingReceivingBu` (`src/farmbench/tools/registry/logistics.ts:160`) |
| Evidence class | `source-verified`; prior L-02 re-checked in source |

## End-to-end trace

1. `receivingDestinationCapacities` enumerates `BUYER_RECEIVING_CAPACITY_BU`
   (`logistics.ts:186-201`), producing `{dest:'feed_mill', capacityBu:6000, remainingBu:6000}`
   on an empty standard opening.
2. `schedule_delivery` (lines 1418-1447) computes `already + npcBooked + bushels` against
   `capacityBu = receivingCapacityBu(catalog, 'feed_mill')` and returns `SLOT_FULL` with
   `capacityBu`, `farmBookedBu`, `npcBookedBu` and `nextAvailableDay` (a rolling up-to-8-day scan).
3. `get_elevator_matrix` returns the same numbers in `receivingDestinations`, plus
   `remainingCapacityBu` for the chosen buyer (lines 974-1004).
4. `rankHaulDestinations` filters its channel list with
   `remainingReceivingBu(state, channel.id) >= quantityBu` (`lines 524-527`); `feed_mill` is not in
   that channel list (FM-01), so this filter never evaluates it.
5. `unifiedReceivingQueue` (lines 598-622) calls `competitorQueueBuForDay` without a destination
   and feeds `unifiedQueueIdleCostCents`, so the queue/idle readout for `feed_mill` is computed over
   the shared elevator arena (FM-03).

## Assessment

- **Effective:** capacity is always `receivingCapacityBu` from catalog data, never a caller label.
- **Observable:** free capacity for `feed_mill` is visible in `receivingDestinations`, and
  `SLOT_FULL` is returned rather than a silent no-op.
- **Recoverable:** `nextAvailableDay` is discovered by the handler.
- **Defects:** delivered volume is not part of the daily free-space calculation (FM-02); the queue
  readout uses the wrong destination's NPC occupancy and capacity (FM-03); band is provisional
  (L-01/FM-05).
