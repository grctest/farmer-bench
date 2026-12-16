# Stage 3 - Slot booking

Config: seed 1 (no run), `realism_v1`, `standard`, 365 days.

## Gates

| Gate | Result |
|---|---|
| Exposed | Pass - `schedule_delivery` (1298) and `haul_load` (947) registered; `sell_spot` has `scheduleHaul` |
| Reachable | Pass - M/A/E, truck, receiving slot |
| Executed | Pass (source) - delivery item persisted, haul order created |
| Effective | **Partial** - capacity arithmetic is duplicated across the matrix read and the booking gate (`F30-01`) |
| Observable/recoverable | Pass - `SLOT_FULL` carries booked/npc/capacity; `OUT_OF_HOURS` names `schedule_delivery` |
| Settled/durable | Pass (source) - booking consumed by haul |
| Repeatable/economical | Not established |

## Evidence matrix

| Claim | Source symbol | Class |
|---|---|---|
| Booking capacity check is farm + NPC + requested vs catalog capacity | `src/farmbench/tools/registry/logistics.ts:678-690` | SV |
| Farm bookings are summed by destination/day/year | `#bookedDeliveryBu` | SV |
| NPC queue is seeded per day | `#competitorQueueBuForDay` | SV |
| Receiving slots are catalog-derived | `#deliverySlotsForDest`, `#deliveryWithinHours` | SV |
| Matrix exposes remaining capacity separately | `#remainingReceivingBu` (line 188, 904) | SV |
| `scheduleHaulBooking` is defined but has no caller | `#scheduleHaulBooking` (grep: definition only) | SV |

## Trace

- Tools: `schedule_delivery` (M/A/E), `haul_load` (M/A/E), `sell_spot` (E, `scheduleHaul:true`).
- Availability: truck bound, delivery slot, booked bushels, lot at field/elevator as required.
- Handler mutation: appends `delivery` scheduled item; creates haul work order.
- Night: delivery items are consumed at their due tick; NPC queue advances.
- Persisted state: scheduled items validated by the hub.
- Observation: matrix remaining capacity.
- Ledger/NAV: freight posted on haul; handling on settlement.
- Rejection/recovery: `SLOT_FULL`, `OUT_OF_HOURS`, `DELIVERY_REQUIRED`, `SLOT_REQUIRED` - all specific.

## Notes

`F30-01`: `remainingReceivingBu` (matrix) and the inline `capacityBu - booked - npc` (booking) are separate computations of the same quantity; they can drift if one gains a term (e.g. competitor bookings) and the other does not. The audit found no single shared function.
