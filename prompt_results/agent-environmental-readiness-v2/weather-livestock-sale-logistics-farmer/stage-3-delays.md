# Stage 3 — Delays (weather–livestock sale logistics)

## Intent

`lat.md/marketing-channels.md` intends missed pickups to reschedule and cut the receivable, with an agent able to act on the delay.

## Verified implementation

- On a miss, the tick posts a deduplicated `PROCESSOR_PICKUP_MISSED` notice, reduces `amountCents` by `penaltyPct`, and moves the item `+3` days (`livestock.ts:641-664`). `source-verified`.
- `pickupMisses` increments and feeds a standing deduction (`livestock.ts:695-700`). `source-verified`.

## Verdict

**Partial.** Rescheduling is **reactive only**: `manage_scheduled` can move a due item only *after* a miss (`livestock.ts:616-668`); there is no `reschedule_processing` action to move a booking before a forecast-risky night. Finding **F2** (LOW).

## Fix

Add `manage_scheduled action=reschedule_processing` with a bounded fee and a one-move-per-item cap, letting the agent act on the forward `processorPickupRisk` signal.
