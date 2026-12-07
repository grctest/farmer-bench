# Stage 1-2 - Orientation and daily cap

Do reads expose slot availability, queue depth and freight, and is the daily cap enforced by both booking tools?

## Evidence matrix

| Item | Source symbol | Evidence class | Result |
|---|---|---|---|
| Published cap constant | `ELEVATOR_DAILY_BU_CAP = 5000` [[src/farmbench/tools/registry/logistics.ts]] line 110 | source-verified | Fallback only |
| Per-buyer capacity | `receivingCapacityBu` logistics.ts:135-144 from catalog receiving bands (119-125) | source-verified | Real limit |
| Remaining capacity readout | `remainingReceivingBu` 153-168; `receivingDestinationCapacities` 176-191 | source-verified | Agent-visible |
| Matrix tool | `get_elevator_matrix` logistics.ts:935 | source-verified | Exposes capacities |
| Booking cap gate | `schedule_delivery` logistics.ts:1310-1342: `already + npcBooked + bushels > capacityBu` -> `SLOT_FULL` with `nextAvailableDay` | source-verified | Enforced |
| Haul cap gate | `haul_load` logistics.ts:1038-1056: requires `booked >= bushels` (`SLOT_REQUIRED`) | source-visible | Enforced indirectly |
| Freight ranking | `rankHaulDestinations` 442-536 includes distance and `PROVISIONAL_FREIGHT_CENTS_PER_KM * loads` (534) | source-verified | Exposed |

## Trace

- A booking is capped against the destination's catalog band (plus competitor occupancy), not against a single global 5,000. `ELEVATOR_DAILY_CAP` is used only when no band exists (143).
- `haul_load` cannot create capacity: it must find a same-day booking covering the bushels, then consumes that booking (1113-1133), so the cap cannot be exceeded by hauling twice.

## What is broken/missing

The prompt's "5,000-bu cap enforced by both tools" is a stale reference: the binding limit is the per-receiving-key band (H31-2, Low). Orientation is otherwise complete.
