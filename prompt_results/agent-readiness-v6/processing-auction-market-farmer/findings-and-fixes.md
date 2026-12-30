# Findings and fixes

Re-derived from current source on 2026-12-29. Evidence class: **source-verified** only; nothing was runtime-probed.

## Open findings

### PA-01 — Medium — Future processor pickup capacity is never reserved and is accounted against the wrong day

**Where:** `src/farmbench/tools/registry/markets.ts` `send_to_processing` handler (order 66, around lines 2046–2080 and 2436–2452) and `src/farmbench/engine/livestock-processing.ts#processorDeliverySlots` / `#processorCapacityForState`.

**Defect:**
1. `send_to_processing` checks capacity with `processorDeliverySlots({ entries: [one entry], day: state.clock.day, dailyCapacityHead: dailyCapacityHead - usedToday })`. That helper only subtracts `accepted` entries created inside the single call, so existing scheduled processing head on `requestedPickupDay` is not seen. Repeated calls can overbook any future pickup day.
2. The state write always adds `headCount` to `processorDeliveryUsage[<currentYear>-<currentDay>]` and to `withProcessorSlotBooking(..., state.clock.yearIndex, state.clock.day, headCount)` even when `slot.slotDay` is a future day. A future booking therefore consumes capacity on the booking day and reserves nothing on the pickup day.
3. `processor_delivery` only tracks same-day slots (`deliveredToday = slot.slotDay === state.clock.day ? headCount : 0`), and `processorBookedHead`/`processorDeliveryAcceptance` are read for `state.clock.yearIndex/day`. The two processor handlers therefore do not share future-day capacity, and `get_processor_queue` cannot show it.

**Fix:**
- In `processorDeliverySlots` (or a new `reserveProcessorSlot` helper), seed an `existingBookedHead` map keyed by `processorSlotLedgerKey({ processorId, yearIndex, day })` for the requested day, and subtract it before accepting.
- In `send_to_processing`, compute the pickup day's `yearIndex`/`day` from `slot.slotDay`, read `processorBookedHead(state, slotProcessorId, pickupYear, pickupDay)`, pass it as the capacity already used on that day, and persist `withProcessorSlotBooking` against `(pickupYear, pickupDay)` — not the current day. Only update `processorDeliveryUsage` when `slot.slotDay === state.clock.day`.
- In `manageProcessorQueue`, include scheduled `kind === 'processing'` head due on the requested/horizon days, and evaluate `processorDeliveryAcceptance` using the pickup-day booked head (`processorBookedHead`) rather than today's.

**Positive regression scenario:** on day 10 with `dailyCapacityHead` = 100 and a herd of 70, `send_to_processing(headCount: 60, pickupDay: 20)` succeeds and writes the slot ledger under day 20. A second `send_to_processing(headCount: 50, pickupDay: 20)` returns `NO_DELIVERY_SLOT` (20 is fully booked), and a same-day `send_to_processing(headCount: 10)` on day 10 still succeeds (day 10's capacity was not consumed by the future booking).

**Negative regression scenario:** a single `send_to_processing(headCount: 60, pickupDay: 20)` on day 10 must leave today's `processorDeliveryUsage['0-10']` and `processorSlotLedger['processor:0-10']` unchanged, and a `processor_delivery` for 100 head on day 20 must see the 60-head reservation and refuse the excess.

### PA-02 — Medium — `sell_product channel=processor` books a processor pickup without any capacity check or slot reservation

**Where:** `src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct` (the `schedulePickup` branch that calls `processorPickupFromSale`).

**Defect:** `sell_product` with `channel: 'processor'` (or `schedulePickup: true`) books a `kind: 'processing'` scheduled item with an arbitrary bounded `pickupDay`, but never calls `processorCapacityForState` / `processorDeliverySlots` / `withProcessorSlotBooking`. This is a third processor outlet that bypasses the finite daily capacity and the shared slot ledger, so its pickups can collide with `send_to_processing` bookings.

**Fix:** reuse the same capacity-reservation helper as `send_to_processing` (PA-01 fix) before creating the `processorPickupFromSale` row; refuse with `NO_DELIVERY_SLOT` when the requested day is over capacity, and persist the booking against the pickup day.

**Positive regression scenario:** with day 20 already holding a 60-head `send_to_processing` reservation on a 100-head processor, `sell_product(product: 'meat-chicken', qty: 50, channel: 'processor', pickupDay: 20)` returns `NO_DELIVERY_SLOT` and leaves inventory, receivables and scheduled rows unchanged.

**Negative regression scenario:** the same call with `pickupDay: 21` (free capacity) succeeds, appends a scheduled row due on day 21 and updates `processorSlotLedger['processor:0-21']`.

## Re-verified / resolved items (do not re-open)

- **`settleDueProcessing` is private but live.** `src/farmbench/engine/market-system.ts:1150` has a live Night caller at `market-system.ts:571` inside `createMarketSystem`'s `clock.phase === 'night'` block, handles `dueYearIndex` for cross-year dates, and removes each row after once-keyed settlement. Private export is not required (prior report's F-01 was a false positive).
- **Both processor handlers use the shared capacity helpers.** `send_to_processing` and `manage_livestock action=processor_delivery` both call `processorCapacityForState` / `processorDeliverySlots` / `processorBookedHead`.
- **PA-01 (prior) is not reproducible:** `send_to_processing` validates `herdId` (`UNKNOWN_HERD`), species mismatch (`VALIDATION_ERROR`), and head availability (`INSUFFICIENT_INVENTORY`); the hex `herdId` read is `stringArg(input, 'herdId')` with `herd_id` normalised.
- **Deadstock rejection guidance is resolved.** `livestockSaleEnablingTool('DEADSTOCK_NOT_SALEABLE')` returns `husbandry_task action:dispose` (`livestock-sale-gate.ts:143`), and `husbandry_task` is a registered provider-visible tool accepting `dispose` (`animal-care.ts:370,683`).
- **Unbounded `pickupDay` against the Night invariant is not reproducible.** Both `send_to_processing` and `sell_product` bound `pickupDay` to 1..730 (or 1..365 with `pickupYearIndex`) and normalise `dueDay` to 1..365; `assertScheduledItems` has no processing-kind check and `assertNonNegative` accepts the normalised `dueDay`.

## No findings in

- Auction caller-price trust, reserve/fee/shrink welfare maths, unsold rollback.
- Sale-gate parity for live-animal outlets (`livestockSaleGate` / `liveHeadSaleGateBlock`).
- Weight advice state-derived reading and advisory-only scope.
- Observations/NAV/ledger settlement for auction cash, receivables and inventory lots.
