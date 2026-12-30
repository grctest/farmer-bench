# Findings and fixes

Re-derived source-first on 2026-12-29 for the `feed_mill` receiving destination. Evidence classes:
`source-verified` unless stated. No runtime probe was executed and no source/catalog/config was
modified.

## Finding index

| ID | Severity | Summary | Status |
|---|---|---|---|
| FM-01 | High | `feed_mill` has no market-channel row; `get_elevator_matrix` cannot rank or select it and settlement pays no buyer premium/basis | Open |
| FM-02 | Medium | Daily receiving band is reservation-only; booked row is deleted at haul time so delivered bushels do not count against the same-day band | Open |
| FM-03 | Medium | `unifiedReceivingQueue` ignores `dest`, so feed-mill queue/idle readouts use the shared elevator's NPC backlog and 5,000 bu/day unloading rate | Open |
| FM-04 | Low | `feed_mill` has no published delivery slots; `deliverySlotsForDest` silently falls back to `spot_elevator`'s morning/afternoon slots | Open |
| FM-05 (L-01) | Low | The 6,000 bu/day band is provisional (low confidence) and `receiving.json` bypasses the validated catalog bundle | Open |
| FM-06 | Low | `scheduleHaulBooking` calls `withFarmSlotReservation` without `dest`, stamping non-elevator bookings onto the shared elevator arena slot | Open |
| FM-07 | Low | No regression test covers `feed_mill` booking → haul → settle; existing test only checks the capacity map | Open |
| L-02 | — | Prior caveat that `remainingReceivingBu` omits rival occupancy | **Not reproduced in current source** |

---

## FM-01 [High] — `feed_mill` is not a ranked market channel

**Evidence (`source-verified`).**
- `src/farmbench/catalog/data/markets/markets.json` has nine channels; none is `feed_mill`.
- `src/farmbench/tools/registry/logistics.ts#rankHaulDestinations` (`lines 521-529`) filters
  `catalog.markets.channels`, so `feed_mill` is never ranked.
- `get_elevator_matrix` looks up the requested destination in the ranked list and rejects
  `dest: 'feed_mill'` with `VALIDATION_ERROR` (`lines 912-928`).
- `settle_elevator` passes `ranked.some(offer => offer.buyerId === dest) ? ranked : []` to
  `destinationRealizedPriceCents` (`logistics.ts:1680-1684`), which yields 0 premium and 0 basis
  for `feed_mill` (`src/farmbench/engine/elevator.ts:1232-1265`).
- `receiving.json` and `HAUL_DISTANCE_KM` already have `feed_mill` (6,000 bu/day, 24 km), and
  `schedule_delivery`/`haul_load` accept it by name.

**Fix.**
Add a `feed_mill` row to `src/farmbench/catalog/data/markets/markets.json#channels`:
`id: "feed_mill"`, `channel_type: "elevator"`, `crop_ids` matching the feed grains it accepts
(e.g. `corn`, `corn_early`, `barley`, `oats`, `sorghum`, `winter_wheat`, `soybean`),
`delivery_slots: ["morning", "afternoon"]`, and any published `price_premium_pct`.
Alternatively (or additionally) have `rankHaulDestinations` synthesize buyer terms from
`BUYER_RECEIVING_CAPACITY_BU` joined to the buyer catalog when a receiving key has no channel row.
Then `get_elevator_matrix dest=feed_mill` and `destinations[]` include it and its premium/basis
reach `settle_elevator`.

**Regression scenarios.**
- Positive: `get_elevator_matrix {crop:'corn', bushels:1000, dest:'feed_mill'}` returns `OK` with
  `dest: 'feed_mill'`, populated `next`/`destinations` entry and non-zero `remainingCapacityBu`.
- Positive: after the previous change, `settle_elevator` for a feed-mill-hauled lot reports
  `buyerId: 'feed_mill'` and a non-zero `premiumCentsPerBu` when the channel defines a premium.
- Negative: a receiver absent from both the channel table and the receiving catalog still returns
  `VALIDATION_ERROR`, and `spot_elevator`/`coop_contract` ranking is unchanged.

---

## FM-02 [Medium] — Delivered volume does not reduce the same-day band

**Evidence (`source-verified`).**
- `remainingReceivingBu` (`logistics.ts:160-177`) subtracts only `bookedDeliveryBu` (scheduled
  `delivery` rows) and NPC occupancy.
- `haul_load` consumes the covering delivery row (`logistics.ts:1213-1230`), deleting it once the
  haul is scheduled; `applyHaulWorkOrder` also deletes a matching row
  (`crop-haul.ts:678-690`).
- No persisted state records delivered bushels per destination/day (`rg receivedBu` finds only
  coop fields), so after a 6,000 bu feed-mill haul the same day bookable free space returns to
  6,000 and a second same-day booking can exceed the band.

**Fix.**
Persist delivered volume keyed by `(canonicalDest, yearIndex, day)` (for example on the existing
`state.elevator` record or a small `receivingReceipts` map written by `applyHaulWorkOrder`), and
subtract it in `remainingReceivingBu` and in both `schedule_delivery` and `scheduleHaulBooking`
gates. Keep the key idempotent to the haul work-order id so a replayed completion cannot count
twice.

**Regression scenarios.**
- Positive: schedule + haul 6,000 bu to `feed_mill` on day 1; `remainingReceivingBu('feed_mill')`
  is 0 and a same-day `schedule_delivery` for 1 bu returns `SLOT_FULL` with `booked: 6000`.
- Negative: on day 2 the band resets to 6,000; a different receiver (`spot_elevator`) is untouched
  by the feed-mill delivery.

---

## FM-03 [Medium] — Queue readout uses the shared elevator's NPC backlog for feed-mill

**Evidence (`source-verified`).**
- `unifiedReceivingQueue` (`logistics.ts:598-622`) calls
  `competitorQueueBuForDay(state, state.clock.day)` without `dest`.
- `competitorQueueBuForDay` (`lines 295-327`) returns shared-elevator NPC occupancy when `dest` is
  undefined, and returns 0 for `feed_mill` when passed the destination.
- `unifiedQueueIdleCostCents` uses the fixed shared-elevator unloading rate (500 bu/h) and
  10 h/day constants (`src/farmbench/engine/elevator.ts:43-45,1339`), not a destination band.
- `haul_load` (`logistics.ts:1159`) and `get_elevator_matrix` (`line 941`) both call this helper,
  so a feed-mill load can show elevated queue wait/idle cost that its own booking gate does not
  recognize.

**Fix.**
Pass `dest` into `unifiedReceivingQueue` → `competitorQueueBuForDay(state, day, dest)` and let the
queue capacity derive from `receivingCapacityBu(catalog, dest)` so `feed_mill` sees only its own
farm bookings and its own 6,000 bu/day band.

**Regression scenarios.**
- Positive: with the same NPC arena state, `unifiedReceivingQueue(..., 'feed_mill')` reports
  `npcBookedBu: 0` while `spot_elevator` still reports the arena's NPC bushels.
- Negative: booking a farm load to `feed_mill` still raises `queuedBu`/`queueWaitHours` for that
  destination's own booked volume.

---

## FM-04 [Low] — Feed-mill receiving hours are an implicit spot-elevator fallback

**Evidence (`source-verified`).**
- `deliverySlotsForDest` (`logistics.ts:254-268`) chooses channel `feed_mill`, fails to find one,
  and falls back to `spot_elevator`; `receiving.json` carries no slots.
- `schedule_delivery` therefore accepts feed-mill bookings in the same morning/afternoon phases as
  the local elevator (`deliveryWithinHours`, `lines 271-287`).

**Fix.**
Add a `delivery_slots` field to the receiving catalog row (or the new FM-01 channel row) and read
it in `deliverySlotsForDest`; drop the implicit fallback for a known receiving key.

**Regression scenarios.**
- Positive: `deliverySlotsForDest(catalog, 'feed_mill')` returns the feed-mill slots and an
  out-of-slot feed-mill booking returns `OUT_OF_HOURS`.
- Negative: an unknown destination still falls back to `spot_elevator` behavior.

---

## FM-05 (L-01) [Low] — Provisional band outside the validated catalog bundle

**Evidence (`source-verified`).**
- `receiving.json` is imported directly in `logistics.ts:3-5`; it is not read by
  `src/farmbench/catalog/grain-handling.ts` or `src/farmbench/catalog/loader.ts`.
- The file's provenance is `"estimate", confidence: low` and the 6,000 bu/day feed-mill band is
  described in source as provisional (`logistics.ts:124-128`).

**Fix.**
Move the receiving rows into the catalog bundle (add a `receiving` schema to
`src/farmbench/catalog/grain-handling.ts` / the loader) and expose the capacity provenance in
`get_elevator_matrix`. If it stays provisional, add a calibration band in
`src/farmbench/validity/calibration.ts` so drift is tracked.

**Regression scenarios.**
- Positive: a malformed `receiving.json` (duplicate `receiving_key`, negative capacity) fails
  catalog loading rather than silently producing a bad band.
- Negative: the standard catalog still yields the current per-buyer bands.

---

## FM-06 [Low] — Advisory helper stamps non-elevator bookings on the shared arena

**Evidence (`source-verified`).**
- `scheduleHaulBooking` (`logistics.ts:650+`) calls `withFarmSlotReservation(scheduledState,
  dueDay, dueYearIndex, bushels)` without `dest` (`lines 822-827`).
- `withFarmSlotReservation` only skips the arena when `dest` is defined and not a shared key
  (`lines 341-348`).
- `sell_spot` with `scheduleHaul:true` is the caller (`markets-tool-sell-spot.ts:357`), and a
  non-elevator destination would leak a reservation into the shared elevator slot.

**Fix.**
Pass `dest` into that `withFarmSlotReservation` call (matching `schedule_delivery`'s call at
`logistics.ts:1470`).

**Regression scenarios.**
- Positive: a processor/feed-mill booking via `scheduleHaulBooking` leaves `competitors.elevatorSlots`
  unchanged.
- Negative: a `spot_elevator` booking via the same helper still stamps `farmBookedUnits`.

---

## FM-07 [Low] — No regression test exercises the feed-mill entity path

**Evidence (`committed-artifact`).**
- `tests/unit/final-equip-grain-truck.test.ts` lists `feed_mill` in `BUYERS` and checks its
  capacity-map row, but never schedules, hauls or settles a feed-mill load.
- No test asserts `get_elevator_matrix` includes/excludes `feed_mill` or rejects `dest=feed_mill`.

**Fix.**
Add the FM-01/FM-02 positive and negative regressions to the unit suite (e.g.
`tests/unit/entity-readiness/logistics-feed-mill-receiver.test.ts`).

**Regression scenarios.**
- Positive: booking/hauling/settling a feed-mill load on a fixed seed passes the full path and
  posts freight, handling and proceeds once.
- Negative: a full feed-mill day returns `SLOT_FULL` and no inventory mutation.

---

## Prior caveat L-02 — not reproduced

The prompt note said `remainingReceivingBu` omits rival occupancy, so ranking could prefer a
receiver the booking gate then rejects. Current source at `logistics.ts:160-177` subtracts
`competitorQueueBuForDay(state, state.clock.day, dest)`, and `competitorQueueBuForDay` returns the
arena occupancy for the shared-elevator keys (`lines 295-327`). For `feed_mill` the arena has no
occupancy by design (it is not in `SHARED_ELEVATOR_RECEIVING_KEYS`), so there is no rival queue to
omit. Not re-reported as open.

Residual adjacent nuance (not a reproduced L-02): `rankHaulDestinations` filters against
current-day `remainingReceivingBu`, while `schedule_delivery` supports a future `deliveryDay`; a
future-day booking can still hit `SLOT_FULL` after ranking. This is outside the feed-mill-only
scope but worth a follow-up when ranking gains day awareness.
