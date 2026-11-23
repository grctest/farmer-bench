# Stage 4 — Slots

The agent expects a delivery outside available slots to be rejected, citing the enabling tool. Slots are enforced on a real booking: `processorDeliverySlots` runs with a 500-head daily cap and a `NO_DELIVERY_SLOT` result. But the capacity accumulator is keyed to the booking day rather than the pickup day, and the rejection carries no `enablingTool`, so the slot contract is only partly agent-usable.

## What works

- `processorDeliverySlots` (`src/farmbench/engine/livestock-processing.ts:242-311`) is a real allocator: it sorts by ready day, priority and welfare, assigns slots within a horizon, returns `accepted`/`queued`/`capacityUsed`/`dailyCapacity`, caps per-day head at `dailyCapacityHead` (`:276-304`), and is wired into both `send_to_processing` (`markets.ts:1451-1463`) and the depth path (`registry-livestock-depth.ts:476-488`). [[lat.md/livestock-systems#Movement, processing, and reportables]]
- `DEFAULT_PROCESSOR_DAILY_CAPACITY_HEAD = 500` (`livestock-processing.ts:25`) is a finite, published cap. `buy_livestock` housing caps (layer 1500, broiler 2500 — `livestock-constants.ts:7-14`) make a >500-head load constructible, so the cap is reachable.
- A load that cannot be booked returns `NO_DELIVERY_SLOT` with the full plan and usage data (`markets.ts:1464-1479`; depth path `:489-496`), so the rejection is state-backed rather than silent.

## What is broken or missing for an AI agent

- **F-02 — mis-keyed capacity.** `usageKey` is the current day (`markets.ts:1447`), while the slot's `readyDay`/`slotDay` is the future `requestedPickupDay` (`:1454-1462`) and the item's `dueDay` is that slot day (`:1563-1570`). Usage is then written under the booking-day key (`:1598-1604`). Two pickups booked today for different future days compete for the same 500-head bucket, so slot availability for a future day is wrong; `manageProcessorQueue` compounds this by reading only current-day usage (`registry-livestock-depth.ts:71-84`).
- **F-03 — no enabling tool on rejection.** Neither `NO_DELIVERY_SLOT` result (`markets.ts:1465-1479`, `registry-livestock-depth.ts:490-496`) includes an `enablingTool`, yet the opportunity text promises "a processor slot" as a prerequisite (`profit-opportunities.ts:154`). The agent is told a slot is needed but not which tool frees one — and no such tool exists (see stage 7's phantom `reschedule_processing_pickup`).
- The `queued` output of `processorDeliverySlots` is never consumed by production code to auto-schedule a later delivery; on the send path a single entry is passed, so `queued` is always empty. The "7-day horizon" queueing behavior is effectively advisory.

## How to fix

- Key `processorDeliveryUsage` by the delivery/pickup day and have both the send and queue paths read/write that key; add a seeded test that bookings for day 15 and day 20 each see the full 500 head.
- Add `enablingTool` to `NO_DELIVERY_SLOT` (pointing at a real slot-booking/reschedule tool once one exists) and either implement that tool or remove the misleading prerequisite text.
- Consume `slotPlan.queued` to schedule a real future `kind:'processing'` item so an over-capacity load is deferred rather than dropped.

## Evidence

Source-verified: `livestock-processing.ts:25,242-311`; `markets.ts:1447-1479,1563-1574,1598-1604`; `registry-livestock-depth.ts:71-84,476-496`; `livestock-constants.ts:7-14`; `profit-opportunities.ts:151-155`. Seed-1 probe confirmed the 500-head cap and `usedToday: 0` in the queue read; a `send_to_processing` call on a freshly bought herd was rejected by the *sale gate* (`STANDSTILL_BLOCK`) before slot allocation, confirming gate ordering. [[lat.md/validity#Exploits, metamorphic, and counterfactual]]
