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

## Implementation status (2026-12-31)

Remediation pass on the two open findings plus the same-seam slot-ledger
lifecycle. All statuses below are **Implemented and verified**; no finding is
left blocked or partial.

### PA-01 — Medium — Implemented and verified

- **Status:** Implemented and verified.
- **Files and symbols changed:**
  - `src/farmbench/tools/registry/markets.ts#send_to_processing` (already
    present in current source at dispatch time: pickup-day `(yearIndex, day)`
    derived from `requestedPickupDay`, `processorBookedHead` read for the pickup
    day, `withProcessorSlotBooking` persisted against the pickup day, legacy
    `processorDeliveryUsage` keyed by the pickup day).
  - `src/farmbench/engine/livestock-processing.ts` — added
    `releaseProcessorSlotBooking` and `moveProcessorSlotBookingForDay` for the
    slot-ledger lifecycle (reschedule/cancel/Night miss).
  - `src/farmbench/tools/livestock/registry-livestock-pickup.ts#managePickup`
    — reschedule moves the slot booking (releases old day, refuses a full
    destination with `NO_DELIVERY_SLOT`), cancel releases it; `managePickup` now
    receives the invocation context to resolve the processor id.
  - `src/farmbench/tools/registry/markets.ts` — `manage_pickup` registration
    passes `context`.
  - `src/farmbench/engine/livestock.ts` — a Night missed pickup moves its slot
    reservation with the `+3`-day reschedule.
  - `src/farmbench/tools/input-schema-fallbacks.ts` — added `manage_pickup` to
    `PROCESSOR_PICKUP_HANDLER_ARG_KEYS` (`action`, `id`/`pickupId`/`pickup_id`,
    `pickupDay`/`pickup_day`, `pickupYearIndex`/`pickup_year_index`). Before
    this, the closed fallback schema admitted only common keys, so every public
    `manage_pickup` call was `VALIDATION_ERROR` (`additionalProperties`).
- **Regression tests:**
  `tests/unit/agent-readiness-v6-processing-auction-farmer.test.ts`:
  - `PA-01 future pickup-day slot capacity > a future booking reserves the pickup day and leaves today untouched`
  - `... > get_processor_queue publishes future booked pickup days`
  - `... > processor_delivery on the pickup day sees the future reservation`
  - `processor slot ledger lifecycle > rescheduling a pickup moves the slot booking`
  - `... > cancelling an inventory pickup releases its slot booking`
  - `Night pickup-miss slot move helper > a missed pickup move releases the old day and reserves the new day`
  - `... > moving with no booking on the source day is a no-op`
- **Evidence:** `bun test tests/unit/agent-readiness-v6-processing-auction-farmer.test.ts`
  → 11 pass / 0 fail. Existing
  `tests/unit/engine/agent-sales-readiness-v2-processing-custom-slaughter.test.ts`
  → 13 pass; `tests/unit/engine/pickup-risk-weather.test.ts` → 7 pass;
  `tests/unit/agent-readiness-v2-crossfile.test.ts -t "processor slots"` → 1 pass.
- **Intentional behavior change:** a reschedule that targets a full pickup day
  is now refused with `NO_DELIVERY_SLOT` instead of silently exceeding the cap,
  and cancel/reschedule/Night-miss now keep the slot ledger consistent with the
  scheduled row.

### PA-02 — Medium — Implemented and verified

- **Status:** Implemented and verified.
- **Files and symbols changed:**
  - `src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct`
    — the `schedulePickup` / `channel: 'processor'` branch now derives the
    pickup-day `(yearIndex, day)` from `effectivePickupDay`, reserves the slot
    with `processorBookedHead` + `withProcessorSlotBooking`, refuses over
    capacity with `NO_DELIVERY_SLOT` (before any head/inventory removal or
    ledger posting), and persists `extendedSystems.processorSlotLedger` on the
    pickup day. Response now includes `pickupSlotHead`.
- **Regression tests:**
  `tests/unit/agent-readiness-v6-processing-auction-farmer.test.ts`:
  - `PA-02 sell_product channel=processor slot capacity > refuses an over-capacity pickup day and leaves state unchanged`
  - `... > books a free pickup day into the shared slot ledger`
  - `... > a second processor lot pickup on the same day respects the shared cap`
- **Evidence:** `bun test tests/unit/agent-readiness-v6-processing-auction-farmer.test.ts`
  → 11 pass / 0 fail. Existing processor-pickup callers
  (`tests/unit/partial-delivery-blacklist.test.ts` 9 pass;
  `tests/unit/entity-readiness/animals-broiler-meat-basis.test.ts` 4 pass) are
  unaffected because their pickup quantities are small.
- **Intentional behavior change:** `sell_product` processor pickups now count
  against the shared daily processor cap; a lot pickup whose scheduled
  quantity would exceed the day's remaining capacity returns
  `NO_DELIVERY_SLOT` with `enablingTool: get_processor_queue`.

### Re-verified / resolved items

Re-checked against current source on 2026-12-31; all remain resolved:
`settleDueProcessing` private but live at the Night caller; both processor
handlers share the capacity helpers; `send_to_processing` herd/species/head
validation; `DEADSTOCK_NOT_SALEABLE` → `husbandry_task action:dispose`;
`pickupDay` bounded to 1–730 and normalised `dueDay` in 1..365.
