# Stage 1 - Orientation

**Question:** do observation and market reads expose each buyer's basis, freight and
occupancy before a sale?
**Verdict: PARTIAL.** Occupancy, freight, handling and buyer standing are exposed.
Per-buyer basis/premium ranking is exposed only through `get_elevator_matrix`, and that
read contradicts the booking gate on capacity.

## What works

- `src/farmbench/engine/observe-views.ts#buildSalesObservationSlices` publishes the
  `elevator` slice: slot ids, `capacityUnits`, `bookedUnits`, `farmBookedUnits`,
  `availableUnits`, `operatingHoursPerDay`, catalog `deliverySlots`,
  `handlingCentsPerBu`, `freightCentsPerKm` and `queueCostCentsPerHour`
  (observe-views.ts, elevator slice; enabling tool `get_elevator_slots`).
- The `buyerTerms` slice publishes the elevator standing band, its price multiplier,
  the blacklist, and the processor standing key plus price/terms multipliers, all read
  through `src/farmbench/engine/buyer-standing.ts#getBuyerStanding` (observe-views.ts
  buyerTerms branch).
- Each saleable lot carries engine quote fields - `grade`, `gradeDiscountRate`,
  `buyerStandingMultiplier`, `netQuoteCentsPerUnit`, `spotQuoteCentsPerUnit`,
  `moistureDiscountCents`, `crackedGrainPct`, `binMixingDockagePct`,
  `inspectionRecommended`, `traceable` - with `enablingTool: 'sell_spot'`
  (`SalesObservation.saleableLots`).
- `get_market_channels` (`src/farmbench/tools/registry/quotes.ts#getMarketChannels`)
  publishes each channel's premium, direct capacity, sale unit and certification gate.
- `get_elevator_slots` (`src/farmbench/tools/registry/foundation.ts#elevatorSlotReport`)
  reports the shared slot board with booked and available units.

## What is broken or missing for an AI agent

1. **No per-buyer basis/premium in observation.** The only read that ranks buyers by
   net revenue is `get_elevator_matrix`; the observation never carries a destination
   ranking or basis. An agent must know to call the matrix before it can compare
   buyers.
2. **The matrix's capacity read disagrees with the booking gate.** On seed 1, with a
   grain lot, the matrix returns `npcBookedBu: 5000` and, in the same payload,
   `remainingCapacityBu: 5000` for `spot_elevator` with
   `receivingDestinations: [{dest:'elevator', capacityBu:5000, remainingBu:5000}, ...]`.
   `remainingReceivingBu` subtracts only the farm's own bookings
   (`src/farmbench/tools/registry/logistics.ts#remainingReceivingBu`), never
   `competitorQueueBuForDay`, while `schedule_delivery` subtracts both.
3. **The observation shows a permanently full elevator.** The elevator slice's
   `availableUnits` is `capacityUnits - bookedUnits - farmBookedUnits` = 0 on every
   slot every day because the NPC arena books 5,000 of 5,000. The orientation read is
   honest about the saturation but gives no path to it (no tool can release NPC
   capacity).
4. **`queueDays` is a window offset, not a queue.** It is
   `max(slot.day - clock.day)`, i.e. the six-day slot window, not waiting grain
   (observe-views.ts elevator slice).

## How to fix

- Include `competitorQueueBuForDay(state, day)` (or the shared NPC queue) in
  `remainingReceivingBu` and `receivingDestinationCapacities`, so the matrix and
  `schedule_delivery` publish one remaining-capacity number.
- Add the top-N ranked destinations (buyer id, basis, premium, freight, queue wait,
  net) to the observation's sales slice so orientation needs no extra tool call.
- Rename `queueDays` to `slotWindowDays` or derive it from booked bushels.

## Evidence

- File/symbol chain: `observe-views.ts#buildSalesObservationSlices` ->
  `buyer-standing.ts#getBuyerStanding`; `logistics.ts#remainingReceivingBu` ->
  `bookedDeliveryBu` (farm only); `logistics.ts#schedule_delivery` ->
  `competitorQueueBuForDay`.
- Seed-1 probe, day 1: the shared slot is `{capacityUnits:5000, bookedUnits:5000,
  farmBookedUnits:0}` and the matrix payload reports `npcBookedBu: 5000` with
  `remainingCapacityBu: 5000`; `schedule_delivery {dest:'elevator', bushels:1000}`
  returns `SLOT_FULL` with `npcBookedBu: 5000`, `capacityBu: 5000`.
