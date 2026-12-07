# Stages 4-6, 9, 13: hours/slots, review/delegation, receipt, haul queue, durability

## Evidence matrix

| Stage | Tool & schema | Registration | Handler | Mutation | Night | State/invariant | Observation | Source | Evidence |
|---|---|---|---|---|---|---|---|---|---|
| 4 Hours/slots | `schedule_delivery{dest,deliveryDay,bushels}`, `get_elevator_slots{day}` | logistics/competitors, `M/A/E` | `schedule_delivery`; `elevatorSlotReport` | appends `scheduled[]`, mirrors farm slot | arena advance | `scheduled[]`, `competitors.elevatorSlots` | `OUT_OF_HOURS`, `SLOT_FULL{nextAvailableDay}` | `logistics.ts:1262-1365`; `foundation.ts:965-984,1199-1206`; `competitor-arena.ts:103-150` | source-verified |
| 5 Review/delegation | `haul_load`, `settle_elevator` | logistics, `M/A/E` | handlers | work order; settlement | work-order/Night | `ORG_OWNER_ID`; `elevator.settlements[]` | `SLOT_REQUIRED`, `NOT_AT_ELEVATOR` | `logistics.ts:939-1130,1370-2105` | source-verified |
| 6 Receipt/payment | `settle_elevator{lotId}` | logistics | settle_elevator | `sellSpotLot`, ledger | n/a | `ElevatorSettlementRecord`, replay guard | ticket lines | `elevator.ts:1252-1292`; `logistics.ts:1413-1429,1968-1975` | source-verified |
| 9 Haul queue | `haul_load` | logistics | haul | work order queued | scheduler | `unifiedElevatorQueueBu` | queue position/deferred | `logistics.ts:1067-1129`; `elevator.ts:1386-1418` | source-verified |
| 13 Durability | `settle_elevator` retry | logistics | replay check | none on replay | n/a | ticket id persisted | `ALREADY_SETTLED` | `elevator.ts:1252-1292`; `logistics.ts:1409-1429` | source-verified |

## Trace

- `schedule_delivery` gates on the catalog delivery slots (`morning/afternoon` for `spot_elevator`,
  `markets.json:36`) and returns `OUT_OF_HOURS` otherwise (`logistics.ts:1277-1289`). Capacity is
  `receivingCapacityBu` (5,000 bu for `spot_elevator`, `receiving.json:10-14`) minus farm bookings and
  NPC bookings; a full day returns `SLOT_FULL` with the next available day
  (`logistics.ts:1310-1343`).
- `get_elevator_slots` reads the competitor arena's rolling seven-day slots
  (`competitor-arena.ts:103-150`). Each slot has `capacityUnits`, NPC `bookedUnits` and
  `farmBookedUnits`, but the report sums only `capacityUnits` and `bookedUnits`
  (`foundation.ts:965-984`), so `availableUnits` omits the farm's own reservations - see ELE-M1.
- `haul_load` requires a same-day booking covering the bushels (`SLOT_REQUIRED`,
  `logistics.ts:1038-1056`), charges freight, computes queue cost from the unified farm+NPC queue and
  creates a haul work order.
- `settle_elevator` requires the lot to be at the elevator (hauled), prices from engine truth
  (caller price/basis/premium ignored and echoed), applies shrink, drying, grade, dockage,
  inspection and queue lines, and reconciles the ticket net to posted cash before persisting the
  receipt (`logistics.ts:1543-1562,1930-1975`).
- Replay: the ticket id is state-derived (`SETTLE-<wo>-<year>-<day>-<lot>`) and checked before the lot
  lookup, including an echoed `ticketId` (`logistics.ts:1403-1429`); the persisted settlement is the
  durable guard across ticks and year boundaries.
