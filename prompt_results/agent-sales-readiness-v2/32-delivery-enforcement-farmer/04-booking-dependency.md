# Stage 4 - Booking dependency

Question: when required, does the sale refuse to settle until a logistics booking and haul exist?

**Verdict: WORKS WHEN ENFORCEMENT IS ACTIVE, WITH POINTER/COST GAPS.** A farm-stored lot cannot settle until it is physically at the elevator, and reaching the elevator requires a same-day booking plus a haul. The chain was exercised end to end on seed 1. The refusal chain, however, names the wrong first tool and gives no cost or next-step preview.

## What works

- **source-verified** `sell_spot` refuses an undelivered lot with `DELIVERY_REQUIRED` (`src/farmbench/tools/registry/markets-tool-sell-spot.ts:342-360`), and `scheduleHaulBooking` creates a delivery booking plus a haul work order (`src/farmbench/tools/registry/logistics.ts:593-787`).
- **source-verified** `haul_load` requires a same-day booking covering the bushels: it returns `SLOT_REQUIRED` otherwise (`logistics.ts:1069-1087`), and it consumes the booking only after work-order creation succeeds (`:1146-1167`).
- **source-verified** `settle_elevator` requires the lot to be in elevator storage and returns `NOT_AT_ELEVATOR` with `enablingTool: 'haul_load'` and `nextTool: 'activate_work_order'` otherwise (`logistics.ts:1496-1533`).
- **source-verified** Haul completion moves grain into a received elevator lot, posts the handling fee, increments `elevator.tickets` and consumes the booking (`src/farmbench/engine/crop-haul.ts:667-701`; `lat.md/crop-operations.md:35`).
- **runtime-probed** Full chain on seed 1 morning: `schedule_delivery {dest:'coop_contract', bushels:10, deliveryDay:1}` -> `OK DELIVERY-1`; `haul_load {lotId, fieldId:'F-001', bushels:10, dest:'coop_contract', machineId:'grain_truck_25t', operatorId:'W-owner'}` -> `OK`, activation `OK`, freight 777c posted; by evening the work order was `complete`, `elevator.tickets` 1, received lot `L-WO-001-ELEV` (10 bu), booking consumed; `settle_elevator {lotId:'L-WO-001-ELEV', quantityBu:10}` -> `OK`, net 4,690c.
- **runtime-probed** `settle_elevator` on an undelivered lot -> `NOT_AT_ELEVATOR`, cash delta 0.

## What is broken or missing

- **source-verified** `DELIVERY_REQUIRED` names `enablingTool: 'haul_load'` (`markets-tool-sell-spot.ts:350-359`), but the immediate missing step is `schedule_delivery`: `haul_load` without a booking returns `SLOT_REQUIRED` (`logistics.ts:1075-1087`) whose data has **no** `enablingTool` field (only a free-text reason mentioning `schedule_delivery`).
- **runtime-probed** `haul_load {lotId, quantity:10}` with no booking and no field id -> `UNKNOWN_FIELD {fieldId: ''}`; with `fieldId` -> `SLOT_REQUIRED {dest, bushels, booked, reason}`. Following the `DELIVERY_REQUIRED` pointer leads to two more refusals with weaker structure.
- **runtime-probed** The `DELIVERY_SCHEDULED` payload has no `enablingTool`/`nextTool`, no freight/handling/queue estimate, and no indication that the booking is unconsumed; the actual haul later charged 777c. The work order was `proposed` and needed `activate_work_order` (or a truck id).
- **source-verified** `sell_spot`'s `scheduleHaul` path calls `scheduleHaulBooking` with `allowOutOfHours = true` (`markets-tool-sell-spot.ts:362-370`), while standalone `schedule_delivery` enforces catalog receiving slots (`logistics.ts:1313-1325`). `sell_spot` is evening-only (`phase: 'E'`) and `spot_elevator` slots are morning/afternoon (`src/farmbench/catalog/data/markets/markets.json`), so this path books at an hour the same booking would normally be refused.
- **source-verified** The delivery item is not bound to a lot (`bookedDeliveryBu` sums by destination/day, `logistics.ts:529-545`), so any lot's haul can consume any booking at that destination; a partial or wrong-lot haul leaves the rest to be penalized at night.
- **runtime-probed** At seed 1 day 1 the shared `spot_elevator` is fully occupied by NPCs (5,000/5,000), so `schedule_delivery` returns `SLOT_FULL` with `nextAvailableDay: 8` even though `get_elevator_matrix` showed `remainingBu: 5000` for that receiver (see stage 7).

## Fix

Return `enablingTool: 'schedule_delivery'` (and `nextTool`) on `DELIVERY_REQUIRED`, add `enablingTool: 'schedule_delivery'` to `SLOT_REQUIRED`, return `{bookingId, nextTool:'activate_work_order', estimatedFreightCents, estimatedHandlingCents, estimatedQueueCents}` on `DELIVERY_SCHEDULED`, pass `allowOutOfHours = false` (or return the next open window), bind bookings to a lot id, and make `remainingReceivingBu` subtract NPC occupancy.
