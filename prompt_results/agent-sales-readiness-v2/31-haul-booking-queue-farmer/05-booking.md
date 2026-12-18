# Stage 5 — Booking

**Question:** do `schedule_delivery` and `haul_load` mutate state and move grain toward a payable ticket?

**Docs:** `lat.md/tool-catalog.md#Markets and logistics`, `lat.md/crop-operations.md#Hauling and storage`, `lat.md/scheduler.md#Capacity`.

## What works

- **source-verified** `schedule_delivery` appends a persisted `kind: 'delivery'` item (`id`, `dueDay`, `dueYearIndex`, `productId` = canonical receiving key, `quantity`, `unit: 'bu'`) and mirrors the reservation into the competitor slot's `farmBookedUnits` through `withFarmSlotReservation`. It refuses out-of-hours phases and over-capacity days.
- **source-verified** `haul_load` requires the same-day booking, selects the lot (bushel-only), gates crop-share and prior-haul reservations, binds a capable truck and operator, creates the `haul_grain` work order, activates it, consumes the booking only after success, and posts freight (`marketing` debit / `cash` credit) through `postLedgerEntry`.
- **source-verified** At work-order completion `src/farmbench/engine/crop-haul.ts#applyHaulWorkOrder` mints the deterministic receipt lot `L-<orderId>-ELEV` (idempotency key `hasHaulReceipt`), moves bushels out of the source lot into the elevator lot with `buyerId: effectData.dest`, carries moisture/grade/DON/germination/variety/wet-hours/drying-paid provenance, posts the 3c/bu handling fee, increments `elevator.tickets`, and removes a matching delivery booking.
- **probe-verified (P2)** Seed 1, 2,400-bu processor booking, 800-bu haul: freight 7,770c posted, work order `WO-001` created and activated, completed two phases later, received lot `L-WO-001-ELEV` (800 bu, `storage: elevator`, `buyer: processor`), `elevator.tickets` 1, leftover booking 1,600 bu.
- **probe-verified (P5)** `haul_load` with 2,000 bu is refused `PAYLOAD_EXCEEDED` (`capacityBu 892`, `payloadTons 25`); 800 bu succeeds.

## What is broken or missing

- **probe-verified (P4) / source-verified** A successful `sell_spot scheduleHaul` returns `ok: false`, `status: 'rejected'`, `code: 'DELIVERY_SCHEDULED'` even though it has created the booking and an active haul work order. `DELIVERY_SCHEDULED` is registered but absent from `ACCEPTED_TOOL_RESULT_CODES` and `INFORMATIONAL_TOOL_RESULT_CODES`, so `toolStatusForCode` classifies it as a rejection. The result data also describes the pre-activation order (`status: proposed`, `operatorId: null`) while the committed order is `active`. An agent is told its successful booking failed and is shown stale order state. The path also charges no freight: `scheduleHaulBooking` activates the order but has no freight posting, whereas `haul_load` posts freight for the same move.
- **probe-verified (P5) / source-verified** One `haul_load` moves at most one truck payload (892 bu on the 25-short-ton grain truck via `src/farmbench/engine/crop-haul.ts#haulLoadGate`), while the daily band is 5,000 bu and `schedule_delivery` accepts a 3,000-bu processor booking (1,000 at the co-op) under the shipped NPC occupancy. Clearing such a booking needs four (or two) hauls through a single truck slot (`capacityResourcesForState` derives `trucks` from serviceable `grain_truck*` units), so a large booking is a miss-penalty trap.
- **source-verified** A haul work order is planned as a field pass, not a truck trip: `createOperationWorkOrder` takes `acres` from `acresForZoneCreate` (default `field.acres`) and hours from implement width/speed. In P4 the order carried `acres: 40`, `areaRateAcH: 7.1166`, `totalDistanceKm: 28.166` for an 800-bu haul; in P2 it took ~1.4 phases to complete. Bushels, road distance and queue do not enter the duration. The generic `acres` key is accepted from the shared fallback vocabulary, so a caller can shrink the order by passing acres, but that is a field-area knob, not a truck-trip model, and nothing documents it for hauling.
- **source-verified** Fuel and wear use the field-pass distance (`chargedRoadKm`) while freight uses the destination road distance (`haulDistanceKm`), so the same haul is priced twice on two different geographies. The destination distance itself has three copies (`logistics.ts#HAUL_DISTANCE_KM`, `task-assignments.ts#haulDistanceKmForDest`, `crop-haul.ts#RECORDED_HAUL_DISTANCE_KM`); for the co-op, logistics uses the seeded neighbour's 4.2 km while the other two return 28 km.
- **source-verified** `haul_load` consumes the booking at invoke, before the work order completes. A haul that completes days later never triggers the delivery-window miss, while a haul booked through `sell_spot scheduleHaul` (booking left until completion) can be charged a miss while grain is en route. Two booking lifecycles for one window.
- **source-verified** `haul_load` does not re-check receiving hours (`schedule_delivery` enforces morning/afternoon for the elevator; the haul runs in any `M/A/E` phase), and freight is not refunded if the order is later cancelled.

## Fix

1. Classify `DELIVERY_SCHEDULED` as an accepted/queued result (or return `OK` with a `booking` payload) and return the post-activation order view.
2. Plan haul hours from `truckLoadsForBushels(bushels) × roadDistanceKm / truckSpeed` (or accept an explicit load count) instead of field acres; use the same distance for fuel and freight.
3. Auto-split a booking into truck loads, or cap bookable bushels per day by `truckSlots × loadsPerTruck × payload`.
4. One booking lifecycle: consume the booking on verified arrival (or on haul start for both paths) and stamp the haul order's due day so a late arrival is attributable.
5. Enforce receiving hours at haul start.
