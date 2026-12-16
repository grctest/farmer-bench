# Findings and fixes

## PA-2 — Medium — Future pickup-day capacity is neither reserved nor shared
- **Owner:** `src/farmbench/tools/registry/markets.ts` `send_to_processing` capacity check; `src/farmbench/engine/livestock-processing.ts#processorDeliverySlots` (807).
- **Evidence (source-verified):** the handler validates `pickupDay ≥ today` and checks capacity against the current slot ledger; nothing reserves the requested future day, and the older `processor_delivery` verb books through the same ledger without a shared future-day reservation.
- **Impact:** an agent (or two agent calls) can promise more head than the processor can take on that day; the receivable is still booked, so the queue silently overbooks.
- **Fix:** reserve the requested day at booking (slot ledger keyed by absolute day) and have every processor outlet consult it; release on cancellation.
- **Positive regression:** two bookings of the daily capacity on the same future day → the second is refused with `NO_DELIVERY_SLOT`.
- **Negative regression:** bookings on distinct days both succeed.

## PA-3 — Medium/Low — `pickupDay` has no upper bound
- **Owner:** `markets.ts` pickupDay validation; `livestock-processing.ts#processorPickupFromSale` (489-512).
- **Evidence (source-verified):** validation is `isSafeInteger && >= clock.day`; the scheduled item's year rolls by `Math.floor((requested-1)/365)`, so a huge day maps to a far future year. The dated claim that the Night invariant then rejects the item was **not re-derived** in this audit.
- **Fix:** bound `pickupDay` to the current crop year (or a published horizon) and reject beyond it with a specific code.
- **Positive regression:** `pickupDay = today + 400` is refused.
- **Negative regression:** `today + 14` books normally.

## PA-4 (prior Low F3) — Low — Deadstock rejection names the wrong remedy
- **Owner:** `src/farmbench/engine/livestock-sale-gate.ts:134`.
- **Evidence (source-verified):** `DEADSTOCK_NOT_SALEABLE` maps to `manage_livestock action:depopulate`; the working remedy is `husbandry_task task=dispose`.
- **Fix:** map to the disposal task (predation variant when registered).
- **Positive regression:** disposal clears the block.
- **Negative regression:** no deadstock → no code.

## Resolved / not reproduced (re-verified)
- Both processor handlers call `processorCapacityForState`/`processorDeliverySlots`.
- `settleDueProcessing` is called at `market-system.ts:550`.
- PA-01: `markets.ts` reads `herdId` with `UNKNOWN_HERD`, species-mismatch and head checks.
