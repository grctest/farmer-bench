# Stage 2: Canonical destination

**Stage verdict: Fully functional** — every source-verifiable gate passes. Evidence class: **source-verified** (current `src/`), **committed-artifact** (catalog row). No runtime probe was performed.

Entity-specific question: does `canonicalDeliveryDest` bind each ranked buyer to one receiving key so bookings cannot be split across aliases?

## Evidence matrix

| Gate | Status | Evidence (class) |
|---|---|---|
| Exposed | PASS | `canonicalDeliveryDest` is exported from `logistics.ts` and used by the matrix, `schedule_delivery`, `haul_load` and `scheduleHaulBooking` (source-verified). |
| Reachable | PASS | `schedule_delivery dest=feed_mill` calls `canonicalDeliveryDest(requestedDest)` before any capacity check (source-verified). |
| Executed | PASS | The canonical key is written as the booking's `productId` and used by `bookedDeliveryBu`, `haul_load` booking consumption and `withFarmSlotReservation` (source-verified). |
| Effective | PASS | `CANONICAL_DELIVERY_DEST` maps `band.buyer_id → band.receiving_key` from the same catalog as the band; `feed_mill` maps to `feed_mill`, so no alias can split its capacity (source-verified / committed-artifact). |
| Observable and recoverable | PASS | The canonical dest is echoed in `schedule_delivery` results (`dest`, `booked`, `farmBookedBu`, `npcBookedBu`) and `haul_load` (`bookingDest`) (source-verified). |
| Settled and durable | PASS | The booking is persisted on `state.scheduled` under the canonical `productId`; haul completion removes the matching booking by canonical dest (source-verified). |
| Repeatable and economical | NOT VERIFIED (no probe) | No second-truck dispatcher run was re-probed. |

## Complete trace

| Field | Value |
|---|---|
| Public tool | `schedule_delivery` (order 53), `haul_load` (order 18), `get_elevator_matrix` (order 54.25) |
| Handler | `logisticsToolEntries` → `schedule_delivery.invoke`, `haul_load.invoke`, `getElevatorMatrix.invoke` |
| Mutation | `state.scheduled` booking row keyed by canonical `productId`; `withFarmSlotReservation` mirrors the farm reservation onto the shared arena slot |
| Night caller | `crop-completion.ts#applyHaulWorkOrder` (via `completeCropWorkOrder`) removes the fulfilled booking and mints the received lot |
| Observation | `bookedDeliveryBu(state, canonicalDeliveryDest(dest), day, yearIndex)` is the single occupancy reader used by matrix, booking gate and haul gate |
| Ledger effect | None at canonicalization; freight posted in `haul_load`, proceeds in `settle_elevator` |
| Exact source symbols | `src/farmbench/tools/registry/logistics.ts#canonicalDeliveryDest` (line 237), `#CANONICAL_DELIVERY_DEST` (line 231), `#bookedDeliveryBu` (line 529), `schedule_delivery.invoke` canonicalization (line 1308), `haul_load.invoke` `canonicalDest` (line 1107) and booking consumption (lines 1153–1167) |
| Evidence class | source-verified + committed-artifact |

## Entity-specific checks

- `canonicalDeliveryDest` is built from `receivingBands.receiving` via `Object.fromEntries(bands.map(b => [b.buyer_id, b.receiving_key]))`; for `feed_mill` the identity mapping is `feed_mill → feed_mill` — **PASS** (source-verified).
- Bookings cannot be split across aliases: `bookedDeliveryBu` re-canonicalizes its `dest` before filtering `state.scheduled` by `productId`, and `haul_load` consumes the booking using the same canonical key — **PASS** (source-verified).
- The buyer id stays authoritative for premium at settlement: `settle_elevator` reads `dest` from the requested value or the hauled lot's `buyerId` (stamped `effectData.dest` in `crop-haul.ts#applyHaulWorkOrder`), while the *capacity* key is canonical — **PASS** (source-verified). Note the economic consequence of there being no channel row is tracked under `FM-NO-MATRIX-ROW` in stage 4.

## Findings

- No stage-specific finding beyond the pack-wide items in [findings-and-fixes.md](findings-and-fixes.md).

Back to the [pack index](README.md).
