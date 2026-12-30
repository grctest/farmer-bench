# Stage 3 — Public view versus real slots

Does `publicCompetitorRows` disclose capacity while
`competitorQueueBuForDay` actually removes bookable elevator slots, with no
double-booking?

**Result: Pass (source-verified)** on slot gating; **one High finding** in the
shared-market readout (NH-H1) and **one Low** defect (dead full-slot alert,
NH-L1). No runtime probe.

## Evidence matrix

| Requirement | Public surface / predicate | Handler & engine mutation | Persisted state / invariants | Observation / alert | Ledger & NAV | Source symbol | Evidence class |
|---|---|---|---|---|---|---|---|
| Public competitor view | `get_competitors` (domain `competitors`, phase `*`, read-only); `get_shared_market`; `get_elevator_slots` | `get_competitors` returns `competitorArenaSummary` + `publicCompetitorRows` + `shareArenaCapacity` + `clearSharedMarket` + `relativeNavRanking` + per-service `contractorCapacity` | reads `state.competitors` only | rows, occupancy, owners, starting parcels | no ledger | `src/farmbench/tools/registry/advanced-systems.ts#competitorsTool` | `source-verified` |
| Real queue removal | — | `competitorQueueBuForDay(state, day, dest)`: 0 for non-shared dest; with a roster, returns `competitorQueueBuForAbsoluteDay` (calendar fact, independent of the rolling window); without a roster falls back to slot `bookedUnits` | — | — | — | `src/farmbench/tools/registry/logistics.ts#competitorQueueBuForDay`, `src/farmbench/engine/competitor-arena.ts#competitorQueueBuForAbsoluteDay`, `#competitorElevatorQueueUnits` | `source-verified` |
| Booking gate (elevator) | `schedule_delivery` (domain `logistics`, phase `M/A/E`) | checks `booked + npcBooked + bushels > receivingCapacityBu` → returns `SLOT_FULL` with `booked`, `farmBookedBu`, `npcBookedBu`, `capacityBu`, `nextAvailableDay` (scans 1..8) | on success appends `kind: 'delivery'` scheduled row and mirrors the reservation | response payload; observation elevator slice | no ledger movement at booking | `src/farmbench/tools/registry/logistics.ts#schedule_delivery` | `source-verified` |
| Booking gate (haul) | `haul_load` | requires a same-day booking (`SLOT_REQUIRED`), then prices the unified farm+NPC queue; `withFarmSlotReservation` mirrors into the slot clamped to `capacity − booked` | `state.scheduled` | `queuedBu`, `queueWaitHours`, `queueIdleCents` | freight/posting only at sale | `src/farmbench/tools/registry/logistics.ts#haul_load`, `#unifiedReceivingQueue`, `#withFarmSlotReservation` | `source-verified` |
| No double-booking | `get_elevator_matrix` (read-only) prints per-buyer `remainingBu` | `remainingReceivingBu` = `capacity − bookedDeliveryBu − competitorQueueBuForDay`; the gate uses the same three terms | slot mirror keeps `farmBookedUnits <= capacity − bookedUnits` | `get_elevator_matrix` remaining capacity; observation `elevator` slice `availableUnits` | — | `src/farmbench/tools/registry/logistics.ts#remainingReceivingBu`, `#receivingDestinationCapacities` | `source-verified` |
| Destination scoping | — | `SHARED_ELEVATOR_RECEIVING_KEYS = {'elevator', 'spot_elevator'}`; NPC queue only applies to the shared bands, never to `processor`/`coop_contract`/`feed_mill`/`food_hub`/`direct_csa` | — | `get_competitors` + `get_elevator_matrix` | — | `src/farmbench/tools/registry/logistics.ts#competitorQueueBuForDay` | `source-verified` |
| Owner breakdown | `get_competitors` | `competitorArenaSummary.bookedUnitsByOwner` derives per-owner units from `competitorBookedUnits(definition)` and `sharePct` on the declared sum | — | rows | — | `src/farmbench/engine/competitor-arena.ts#competitorArenaSummary` | `source-verified` |
| Shared-market capacity | `get_shared_market` | `contractor.weeks[]` applies the NPC share; the duplicate top-level `contractorCapacity[]` does **not** | — | two conflicting `remainingCapacityPct` values in one response | — | `src/farmbench/tools/registry/foundation.ts#sharedMarketReport` | `source-verified` (defect NH-H1) |
| Alert on full slot | observation alerts | condition `slot.bookedUnits >= slot.capacityUnits` | — | enabled tool `get_elevator_slots` | — | `src/farmbench/engine/observe-alerts.ts` (elevator slot loop) | `source-verified` (defect NH-L1) |

## Capacity arithmetic for the shipped catalog

- `ELEVATOR_DAILY_BU_CAP = 5000` and `BUYER_RECEIVING_CAPACITY_BU['elevator'] =
  BUYER_RECEIVING_CAPACITY_BU['spot_elevator'] = 5000` (`receiving.json`).
- `competitorElevatorQueueUnits = 4000` (see stage 2).
- So per shared receiving key the farm has `5000 − 4000 = 1000` bu/day
  (2,000 bu/day across the two shared keys), and `get_elevator_slots` shows 7
  days × 5000 capacity with 7 × 4000 booked (7,000 available in aggregate).

The public view and the gate read the same numbers: `get_competitors`
`elevatorBookedUnits` = 28,000, `elevatorCapacityUnits` = 35,000;
`get_elevator_slots` sums the same slot rows; `remainingReceivingBu` subtracts
4,000 for each shared key. No double-booking path was found: the booking gate,
`remainingReceivingBu` and the slot mirror compute from the same
`bookedDeliveryBu + competitorQueueBuForDay` pair, and the farm mirror is
clamped to the free remainder.

## Findings

- **NH-H1 (High)** — `get_shared_market`'s top-level `contractorCapacity` omits
  `npcBookedSharePct` while its own `contractor.weeks` applies it.
- **NH-L1 (Low)** — the "elevator slot is fully booked" observation alert can
  never fire because pooled `bookedUnits` is capped at `capacity − farmReserve`.
