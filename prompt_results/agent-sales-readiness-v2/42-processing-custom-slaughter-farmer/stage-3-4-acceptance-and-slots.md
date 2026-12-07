# Stages 3-4: Acceptance helper and Slots

## Stage 3 — Acceptance helper

Design intent: [[lat.md/livestock-systems]] says `processorDeliveryAcceptance` enforces processor acceptance (weight, welfare, disease, residue, capacity).

| Field | Trace |
|---|---|
| Public tool/action & schema | `processorDeliveryAcceptance(input)` (engine/livestock-processing.ts:964-1024). Returns `accepted`, `priceMultiplier`, `reasons`, `nextSlotDay`, `grade`. |
| Registration / availability | Internal engine function. |
| Handler | Called by `send_to_processing` at tools/registry/markets.ts:1636-1648 with head, weight bounds, welfare score, slot day, carcass grade, requested/booked head and daily capacity. |
| Engine mutation | None (pure gate); refusal stops the send before head removal. |
| Scheduler/Night caller | n/a |
| Persisted state & invariants | Inputs come from persisted herd state and the slot ledger; caller `avgWeightKg`/`grade` are listed as ignored (markets.ts:1612-1622). |
| Observation/alert | `DELIVERY_REJECTED` with `reasons` (:1649-1662). |
| Ledger/NAV settlement | n/a |
| Source symbol | engine/livestock-processing.ts:964 |
| Evidence class | source-verified |

Result: **not dead code.** It has a live caller and its refusal is honoured before any state mutation.

## Stage 4 — Slots

Design intent: [[lat.md/livestock-systems]] says capacity is a persisted per-processor slot ledger and `withProcessorSlotBooking` refuses an over-capacity load before head removal.

| Field | Trace |
|---|---|
| Public tool/action & schema | `processorDeliverySlots(input)` (engine/livestock-processing.ts:806-879); `processorCapacityForState` (:146); `processorBookedHead` (:193); `withProcessorSlotBooking` (:227). |
| Registration / availability | Internal, used by `send_to_processing` and `get_processor_queue`. |
| Handler | Slot plan at markets.ts:1473-1485 (requires `slot.slotDay === requestedPickupDay`, else `NO_DELIVERY_SLOT`). Slot-ledger check at :1630-1648. Booking at :1817-1823. |
| Engine mutation | `processorSlotLedger` and `processorDeliveryUsage` are updated. |
| Scheduler/Night caller | Consumption of the reserved slot is documented in [[lat.md/tests/unit-engine]] ("processor slot reservation and consumption"). |
| Persisted state & invariants | `processorSlotLedger[processorId:year-day]`, `processorDeliveryUsage[year-day]`. |
| Observation/alert | `NO_DELIVERY_SLOT` carries the full `slotPlan` but no `enablingTool` (F42-2). |
| Ledger/NAV settlement | n/a (capacity only). |
| Source symbol | engine/livestock-processing.ts:806, :227 |
| Evidence class | source-verified |

Result: slots do constrain the send, but the ledger day is the send day rather than the pickup day (F42-1), so future pickup days can be overbooked.
