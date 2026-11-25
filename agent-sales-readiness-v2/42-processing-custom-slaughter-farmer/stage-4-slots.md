# Stage 4 — Slots

The agent expects `processorDeliverySlots` to constrain how many head can be booked. The helper enforces a 500-head daily cap, but `send_to_processing` accounts usage against the booking day rather than the pickup day, so future capacity is mis-metered.

## What works

- `processorDeliverySlots` (`src/farmbench/engine/livestock-processing.ts:438-480`) sorts queue entries by ready day/priority/welfare/id and assigns slots within a 7-day horizon (`:446-480`), capped by `DEFAULT_PROCESSOR_DAILY_CAPACITY_HEAD = 500` (`:34`).
- `send_to_processing` supplies `readyDay: requestedPickupDay` and `day: state.clock.day`, subtracts already-used head from the cap, and rejects when the requested day is not granted (`src/farmbench/tools/registry/markets.ts:980-1012`).
- `NO_DELIVERY_SLOT` returns plan, capacity, used head and the requested pickup day (`:999-1011`).

## What is broken or missing for an AI agent

- `usageKey = ${yearIndex}-${day}` uses the booking day (`markets.ts:980`) and usage is written under that key (`:1171-1174`), while the booked receivable's `dueDay` is `slot.slotDay` (`:1134-1145`). Two pickups booked today for different future days consume the same 500-head bucket, so `remainingToday` for a future pickup is wrong.
- `get_processor_queue`/`manageProcessorQueue` reads only current-day usage (`src/farmbench/tools/livestock/registry-livestock-depth.ts:72`), so an agent cannot see future-day remaining capacity before booking.
- `NO_DELIVERY_SLOT` has no `enablingTool` and no `nextSlotDay` in its result, so the rejection is not actionable even though the slot plan knows the queue.

## How to fix

- Re-key `processorDeliveryUsage` to the delivery day (`dueYearIndex-dueDay`) in both `send_to_processing` and `manageProcessorQueue`, and report per-pickup-day usage.
- Add `enablingTool` and `nextSlotDay` to both `NO_DELIVERY_SLOT` results and tighten the opportunity predicate to check slot availability.

## Evidence

- `src/farmbench/engine/livestock-processing.ts:34,438-480`; `src/farmbench/tools/registry/markets.ts:980-1012,1134-1145,1171-1174`; `src/farmbench/tools/livestock/registry-livestock-depth.ts:72`; `tests/unit/engine/livestock-depth-e.test.ts:369`. [[lat.md/livestock-systems#Movement, processing, and reportables]]
- Probe availability: `--seed 1` blocked by EIO; capacity accounting is source-verified only.
