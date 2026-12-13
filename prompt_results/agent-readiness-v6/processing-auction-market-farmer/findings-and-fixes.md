# Findings and fixes

All findings are **source-verified** against current `src/farmbench`. Runtime behaviour **not re-probed**. Severity per the prompt rubric.

## F1 - Medium - Pickup-day capacity is checked against today's usage and never reserved

- Evidence: `src/farmbench/tools/registry/markets.ts#marketsToolEntries` (`send_to_processing`) passes `dailyCapacityHead: dailyCapacityHead - usedToday` from `processorCapacityForState` (today's key) to `processorDeliverySlots` for an arbitrary `requestedPickupDay`, and never calls `withProcessorSlotBooking`; `src/farmbench/tools/livestock/registry-livestock-depth.ts#manageLivestockDepth` books the slot ledger only when `slot.slotDay === state.clock.day`.
- Impact: overbooking of a future pickup day; a full today blocks future pickups; the two handlers do not share future-day capacity.
- Fix: call `withProcessorSlotBooking` for `slot.slotDay` in both handlers and pass that day's remaining capacity into `processorDeliverySlots`.
- Positive regression: two 400-head bookings for the same future day with 500 capacity -> the second gets `NO_DELIVERY_SLOT`.
- Negative regression: a full today does not block tomorrow.

## F2 - Medium - Unbounded `pickupDay` can persist an invalid scheduled item

- Evidence: `send_to_processing` validates integer and `>= clock.day` only; the item computes `dueDay: dueDay > 365 ? dueDay - 365 : dueDay` with one year of rollover (`markets.ts`). A `pickupDay` above 730 leaves `dueDay > 365`, which the scheduled-item invariant rejects at night close.
- Impact: an out-of-contract but schema-admitted argument reaches `assertStateInvariants` and crashes the night as a harness error.
- Fix: normalize with `((ordinal - 1) % 365) + 1` and `floor((ordinal - 1) / 365)` (as `buy_livestock` does) and bound `pickupDay` to the attempt horizon.
- Positive regression: `pickupDay = 731` on day 10 creates day 1 of year 3.
- Negative regression: `pickupDay` before today returns `VALIDATION_ERROR` and no state change.

## F3 - Low - Deadstock rejection names an unusable remedy

- Evidence: `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleEnablingTool` maps `DEADSTOCK_NOT_SALEABLE` to `manage_livestock action:depopulate`; `src/farmbench/engine/livestock-reportable.ts#depopulationPlan` requires an active reportable-disease standstill, and `src/farmbench/engine/livestock-value.ts#removeHeadAndValue` retires only active individuals.
- Fix: return `husbandry_task action:dispose`.
- Positive regression: the named tool clears the gate.
- Negative regression: depopulate without a standstill still fails.

## Prior-finding status

| Prior id | Claim | Current status |
| --- | --- | --- |
| PA-01 | `send_to_processing` ignores `herdId` | **Not reproducible**: `markets.ts#marketsToolEntries` reads `herdId` with `UNKNOWN_HERD`, species mismatch and head checks. |
| PA-02/03 | Low | No new evidence of those; the capacity/settlement suspicions remain refuted (both handlers call `processorCapacityForState`; `settleDueProcessing` is called at `market-system.ts` line 553). |
