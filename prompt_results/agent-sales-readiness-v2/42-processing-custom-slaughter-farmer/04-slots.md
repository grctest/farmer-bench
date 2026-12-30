# 04 Slots

## Scope

Does `processorDeliverySlots` actually constrain how many deliveries can be booked?

## Source map

- `src/farmbench/engine/livestock-processing.ts#processorDeliverySlots` (line 847) — horizon planner (`horizonDays` default 7).
- `src/farmbench/engine/livestock-processing.ts#processorDailyCapacity` (119), `processorCapacityForState` (190), `processorSlotLedgerKey` (225), `processorBookedHead` (238), `withProcessorSlotBooking` (272), `processorCapacityGate` (154).
- Call sites: `src/farmbench/tools/registry/markets.ts:2067` (`send_to_processing`), `src/farmbench/tools/livestock/registry-livestock-depth.ts:115` (`get_processor_queue`) and `:712` (`process_livestock`).
- Docs: `lat.md/livestock-systems.md:103`, `lat.md/marketing-channels.md`.

## What works

- **The planner is live and enforces a same-day cap.** Seed-1 `probe-send-slots-queue.seed1`:
  - herd capacity is 60 head (single layer herd, `basis: 'herd-scale'`);
  - `send_to_processing` of 40 succeeds and reports `remainingToday: 20`;
  - the remainder of 20 head immediately fails `NO_DELIVERY_SLOT` with `dailyCapacityHead: 20`, `usedToday: 40`, `deferredHead: 20`, `overflowCode: PROCESSOR_CAPACITY_OVERFLOW`, and a queued row at `slotDay: 22`.
- **`process_livestock` also consults the planner** (`registry-livestock-depth.ts:712`) using the larger of the legacy usage and the ledger booking.
- **`get_processor_queue` exposes the same planner** so an agent can see `usedToday` / `remainingToday` before calling.

## What is broken or missing

1. **The ledger is keyed on the request day, not the pickup day.** `send_to_processing` calls `processorBookedHead(state, id, state.clock.yearIndex, state.clock.day)` (`markets.ts:2227-2231`) and `withProcessorSlotBooking(settledState, id, state.clock.yearIndex, state.clock.day, headCount)` (`markets.ts:2445-2450`), and passes `day: state.clock.day` to `processorDeliverySlots` (`markets.ts:2079`). The resolved `slot.slotDay` (the pickup day) is never used as the ledger key (`processorSlotLedgerKey` in `livestock-processing.ts:225`). Consequence: bookings made on different calendar days for the same pickup day are not summed, and the cap resets at midnight.
   - Probe `probe-slot-pickup-day.seed1`: day 1 sends 40 head for `pickupDay: 15`, ledger records `{"prairie_processing:0-1":40}`; day 2 sends 19 head for the **same** `pickupDay: 15`, ledger records `{"prairie_processing:0-2":19}`, and both `PROC-0-1-1` and `PROC-0-2-2` are scheduled due day 15 (59 head total against a 60-head capacity — and capacity recomputed from the remaining herd at 19).
   - The day-2 `get_processor_queue` read still reports `usedToday: 0, remainingToday: 19` even though 40 head are already due on day 15.
2. **Capacity is derived from current herd scale**, `dailyCapacityHead = max(largestHerdHead, min(500, max(1, ceil(total * 0.6))))` (`processorDailyCapacity`, `livestock-processing.ts:119-145`). Because the cap is always ≥ the largest herd, a single full-farm delivery can never overflow; after the animals leave, the cap shrinks and `usedToday` immediately exceeds it (probe `queueAfter40` shows `dailyCapacityHead: 20`, `usedToday: 40`, `remainingToday: 0` even with no livestock left to deliver). In practice the slot constraint is a same-day repeat guard, not a per-pickup-day processor capacity.
3. **`NO_DELIVERY_SLOT` cites no enabling tool and no concrete alternate date.** Response keys from the probe are `[species, herdId, headCount, pickupDay, dailyCapacityHead, usedToday, accepted, queued, capacityUsed, dailyCapacity, deferredHead, overflow, overflowCode]`. The `queued[0].slotDay` is only a planner suggestion (`earliest + horizon`), and nothing says to call `get_processor_queue` or retry on that day. The prompt's expected "rejection citing the enabling tool" is not met.
4. **Capacity when empty reports 1.** With no livestock, `processorCapacityForState` returns `dailyCapacityHead: 1`, `usedToday: 60`, `capacityBasis: 'default'` in `queueAfter40` — a misleading readout for an idle processor.

## Fix

- Key the slot ledger on the resolved pickup day: `processorSlotLedgerKey({ processorId, yearIndex: slotYear, day: slotDayOfYear })` in both `processorBookedHead` and `withProcessorSlotBooking` (`markets.ts:2227-2231, 2445-2450`), and pass the pickup-day booked head into `processorDeliverySlots` (`markets.ts:2067-2081`).
- Make `get_processor_queue` project `state.scheduled` `kind: 'processing'` rows by pickup day so the agent sees real booked head per day.
- Add `enablingTool: 'get_processor_queue'` and `nextSlotDay: slotPlan.queued[0]?.slotDay ?? null` to the `NO_DELIVERY_SLOT` payload (`markets.ts:2080-2094`).
- Return `dailyCapacityHead: 0` (or the default ceiling) when there is no livestock instead of 1.

## Status

- Evidence class: `source-verified` + `runtime-probed` (`probe-send-slots-queue.seed1`, `probe-slot-pickup-day.seed1`).
- Outcome: **partial** — the helper runs and blocks same-day repeats, but it does not bind a pickup-day booking.

