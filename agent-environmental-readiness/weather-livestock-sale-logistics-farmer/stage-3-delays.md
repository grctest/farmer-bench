# Stage 3 — Delays

A missed pickup must delay settlement, not just print a notice. **This part works on the scheduled-processing path:** the Night pass discounts and reschedules the receivable +3 days, and market settlement collects it on the new date. The break is that the agent cannot choose or reschedule the pickup date — `send_to_processing` hard-codes `today + 14` — so "timing sales around pickups" is not an available lever. [[lat.md/events-markets#Markets and prices]] [[lat.md/scheduler#Work scheduling]]

## What works

- On a miss, the livestock pass returns a mutated scheduled item with `amountCents` reduced and `dueDay`/`dueYearIndex` advanced by exactly 3 days (`src/farmbench/engine/livestock.ts:553-575`), plus a `PROCESSOR_PICKUP_MISSED` notice (`:561-568`) and a processor-standing deduction of `3` per miss capped at `6` (`:592-599`). This is real state mutation, not notice-only.
- Settlement is correctly sequenced: `settleDueProcessing` runs only at night (`src/farmbench/engine/market-system.ts#createMarketSystem:185-188`), and `livestock` precedes `markets` in `CANONICAL_SYSTEM_ORDER` (`src/farmbench/engine/tick.ts:18-35`). So on the due night the miss reschedules the item first; `settleDueProcessing` (`:642-702`) then sees a future `dueDay` and does not collect, and on the new due day it posts `cash` debit / `receivables` credit (`:672-695`) and removes the item (`:696-699`). The receivable is not a dead letter — this was an explicit past fix (`:637-641`).
- Year-boundary math is handled: `send_to_processing` wraps a `dueDay > 365` into the next `dueYearIndex` (`markets.ts:1542-1550`), and rescheduling recomputes the ordinal (`livestock.ts:569-574`).

## What is broken or missing for an AI agent

- **Pickup date is not agent-selectable.** `send_to_processing` sets `dueDay = state.clock.day + 14` unconditionally (`markets.ts:1542`) and `manage_livestock action=processor_delivery` uses the slot day from `processorDeliverySlots` (`registry-livestock-depth.ts:541-545`, `livestock-processing.ts#processorDeliverySlots:213-282`) — neither consults the forecast. No tool accepts a desired pickup day, reschedules a booked pickup, or lets the agent wait out a storm before committing.
- **The delay is blind to severity.** Every miss is exactly +3 days (`livestock.ts:560`) regardless of whether it was rain, heat, welfare, or capacity, and regardless of how long the adverse weather lasts. Repeated misses compound only by chance, not by a modelled backlog.
- **A `>10 mm` rain that does *not* trigger a miss produces no delay at all** — heavy rain has no deterministic logistics effect; the only rain-driven consequence is the 2-percentage-point probability bump in [stage 2](stage-2-pickup-outcome.md).
- **Spot sales have no delay at all.** `sellLivestockProduct` settles immediately (see [stage 5](stage-5-sale-execution.md)), so the section-4 sale path cannot be delayed by weather.

## How to fix

- Add a `pickupDay`/`schedulePickup` argument to `send_to_processing` (and a `reschedule_processing_pickup` tool) that accepts a forecast-informed day, bounded by processor slot capacity; let the agent delay a booked pickup before the miss is rolled.
- Scale the reschedule delay with the miss reason/weather intensity and record an explicit `rescheduleCount`/`delayDays` on the scheduled item and in observation.
- Give heavy rain/heat a deterministic delay component in addition to the probabilistic miss, so bad weather reliably costs time.
- Route the section-4 sale through the scheduled path (F-01) so these delays reach the documented tool.

## Evidence

Source-verified: `livestock.ts:521-599`; `market-system.ts:185-188,642-702`; `tick.ts:18-35`; `markets.ts:1542-1553`; `registry-livestock-depth.ts:541-551`; `livestock-processing.ts:213-282`. Runtime probe unavailable (environment EIO), see folder README.
