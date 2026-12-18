# Stage 3: Free capacity

**Stage verdict: Partially functional** — the read is live and catalog-derived but disagrees with the booking gate. Evidence class: **source-verified**. No runtime probe was performed.

Entity-specific question: does `remainingReceivingBu` report the same free space the handler enforces at delivery?

## Evidence matrix

| Gate | Status | Evidence (class) |
|---|---|---|
| Exposed | PASS | `remainingReceivingBu` and `receivingDestinationCapacities` are exported and surfaced in `get_elevator_matrix` as `remainingCapacityBu` and `receivingDestinations[].remainingBu` (source-verified). |
| Reachable | PASS | `get_elevator_matrix` is phase `'*'`, read-only, and returns the per-destination readout for every receiving band including `feed_mill` (source-verified). |
| Executed | PASS | The read performs `receivingCapacityBu - bookedDeliveryBu(...)` on the current day/year (source-verified). |
| Effective | **FAIL (partial)** | `remainingReceivingBu` subtracts **only farm bookings** (`bookedDeliveryBu`), while the booking gate `schedule_delivery` subtracts `already + npcBooked`. The reported free space is therefore larger than what delivery will accept (`FM-RIVAL-OCCUPANCY`) (source-verified). |
| Observable and recoverable | **FAIL (partial)** | The matrix prints `npcBookedBu` separately but `remainingCapacityBu` is not net of it; an agent can be shown room that yields `SLOT_FULL`. The refusal does carry `nextAvailableDay`, so recovery exists but the observation is misleading (source-verified). |
| Settled and durable | PASS | Occupancy persists in `state.scheduled` and `competitors.elevatorSlots`; no ledger effect in the read itself (source-verified). |
| Repeatable and economical | NOT VERIFIED (no probe) | No fixed-seed second-truck run was re-probed; the arithmetic mismatch is source-proved, not runtime-observed. |

## Complete trace

| Field | Value |
|---|---|
| Public tool | `get_elevator_matrix` (order 54.25, phase `'*'`, read-only) |
| Handler | `getElevatorMatrix.invoke` → `receivingDestinationCapacities`, `remainingReceivingBu`, `rankHaulDestinations` |
| Mutation | None (read-only) |
| Night caller | Not applicable to the read; occupancy is written by `schedule_delivery` and consumed by `applyHaulWorkOrder` |
| Observation | `remainingCapacityBu` (line 903) and `destinations[].remainingCapacityBu` (line 927); `farmBookedBu` / `npcBookedBu` / `queuedBu` from `unifiedReceivingQueue` |
| Ledger effect | None for the read; queue-idle cost is posted only at settlement |
| Exact source symbols | `src/farmbench/tools/registry/logistics.ts#remainingReceivingBu` (lines 151–166), `#receivingDestinationCapacities` (line 174), `#bookedDeliveryBu` (line 529), `#competitorQueueBuForDay` (line 283), `schedule_delivery.invoke` capacity gate (lines 1346–1379) |
| Evidence class | source-verified |

## Entity-specific checks

- `remainingReceivingBu(state, 'feed_mill', catalog)` = `max(0, 6000 - booked_farm_feed_mill_today)` — **source-verified**.
- `schedule_delivery dest=feed_mill` accepts only if `already + npcBooked + bushels <= capacityBu` (line 1349); the NPC term is `competitorQueueBuForDay(state, dueDay)` summed over `state.competitors.elevatorSlots` — **source-verified**.
- Therefore, with NPC occupancy `N > 0`, the matrix can report `6000 - farmBooked` free while delivery enforces `6000 - farmBooked - N` — a source-derived mismatch, not a runtime claim. This is finding `FM-RIVAL-OCCUPANCY` — **source-verified**.
- The same omission contaminates `rankHaulDestinations`' `remainingReceivingBu >= quantityBu` filter (line 476), so ranking can prefer a receiver the booking gate then refuses (see stage 4).

## Findings

- `FM-RIVAL-OCCUPANCY` — **Medium** — `remainingReceivingBu` omits rival/competitor occupancy that the booking gate enforces (Open).

Back to the [pack index](README.md).
