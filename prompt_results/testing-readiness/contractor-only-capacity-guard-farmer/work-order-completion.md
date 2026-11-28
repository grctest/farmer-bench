# Work-order completion

Checks that custom-hire work settles into crop state through the same handler as owned-machine work.

## Documented intent
- `lat.md/scheduler.md#Work orders` / `#Carry-over`: contractor orders settle at Night and a booked id can drive `plant_field`.

## Current source
- `settleDueContractorBookings` is wired into the Night labour system. `[source-verified]` (`coop-system.ts:886`; `labor-system.ts:9,702`).
- `plant_field` accepts `contractorBookingId`/`contractor_booking_id` and routes through the shared work-order completion path (`applyCropWorkOrderCompletion`). `[source-verified]` (`tools/registry-work-order-planting.ts:122,1519`).
- Contractor harvest/spray/till bookings are recorded as completed contractor orders with real field effect. `[source-verified]` (`machinery.ts:2023` description and handler).

## Gap
None reproduced in the current tree. `[source-verified]`.

## Resolved
- Earlier "future bookings never become work orders": **fixed** — Night settlement wired and `plant_field` consumes the booking id. `[source-verified]`.

## Verdict
**Pass.**
