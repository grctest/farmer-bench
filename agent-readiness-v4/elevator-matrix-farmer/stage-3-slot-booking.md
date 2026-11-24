# Stage 3 — Slot booking

Booking delivery slots, daily caps, queue wait and haul work orders must be reachable.

## Intended behavior

`lat.md/marketing-channels#Elevator and freight` describes daily receiving capacity, slot booking and queue wait cost; work orders must bind or advertise activation.

## What works now (source-verified)

- `schedule_delivery` (`src/farmbench/tools/registry/logistics.ts:586`) enforces `ELEVATOR_DAILY_BU_CAP` with `SLOT_FULL` and next-available-day hints; fallback arg keys remain exposed (`src/farmbench/tools/input-schema-fallbacks.ts`).
- `haul_load` (`:378`) requires a covering same-day booking (`SLOT_REQUIRED`, `:449-460`), charges freight to a balanced ledger (`:522-548`), and now returns `workOrderId` + `enablingTool: 'activate_work_order'` (`:560-561`). **F-02 hint fixed.**
- Queue wait/idle cost is computed at `:472-478`.

## What is broken or missing now

- **F-02 residual:** the haul order is still `proposed` and needs a separate `activate_work_order` call; no auto-bind (source-verified).
- **F-09:** queue idle cost still comes from leftover farm overbooking (`queuedBu = booked - bushels`, `:472`), not a shared/NPC queue; NPC arena slots never enter the calculation.

## Exact fixes

1. Call `maybeActivateCropWorkOrder` from `haul_load`/`scheduleHaulBooking` (or keep the hint but document the mandatory activation step).
2. Unify farm bookings + NPC arena into one queue view and price demurrage from it.

*v3 fixed-seed probes were not re-run in v4; current state is source-verified.*
