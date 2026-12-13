# Stage 4 - Shared capacity, elevator slots and fatigue of capacity

Stage verdict: **Fully functional** technically.

NPC bookings really occupy the shared elevator day, the farm's reservation is mirrored beside them, and a slot cannot be double-booked or forged.

## Trace

| Concern | Evidence (source-verified) |
|---|---|
| Slots | [[src/farmbench/engine/competitor-arena.ts]] `elevatorSlots` (95-160): seven rolling days `SLOT-<year>-<day>`, `capacityUnits`, `bookedUnits` from NPC contractor capacity, preserved `farmBookedUnits`; refreshed at the day boundary (270-330).
| NPC capacity model | `bookedUnitsForContractorPct` and `contractorCapacityPct` (35% for Hansen) feed booked units; `elevatorBookedUnits`/`bookedUnitsByOwner` published by `competitorArenaSummary` (185-240).
| Farm booking | `bookDelivery`/`schedule_delivery` refuse `SLOT_FULL` when `farm + npc + request > capacity`, with `nextAvailableDay` (registry/logistics.ts:1340-1400); booking mirrors onto the slot (`withFarmSlotReservation`, 305-330).
| Queue | `unifiedReceivingQueue` (registry/logistics.ts:555-580) adds `npcBookedBu` from `competitorQueueBuForDay` (290-303) to the farm's queue and idle cost.
| No forgery | Slots are engine-owned state; the booking handler derives capacity from the catalog, not from caller values.

## Findings

None.
