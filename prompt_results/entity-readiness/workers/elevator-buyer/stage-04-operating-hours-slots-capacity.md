# Stage 4 — Operating hours, slots and capacity (the buyer's schedule)

## Scope
Verify `ELEVATOR_OPERATING_HOURS_PER_DAY` bounds deliveries, `get_elevator_slots` publishes finite slots contested by NPCs, moisture gates acceptance, slots cannot be double-booked or forged, and out-of-hours/out-of-slot deliveries return specific recoverable codes.

## Evidence matrix

| Claim | Symbol | Evidence class |
|---|---|---|
| 10 h/day × 500 bu/h = 5,000 bu/day cap | `elevator.ts#ELEVATOR_OPERATING_HOURS_PER_DAY`, `#ELEVATOR_UNLOADING_RATE_BU_PER_HOUR`; `logistics.ts#ELEVATOR_DAILY_BU_CAP` | source-verified |
| Receiving slots from the catalog: morning/afternoon for `spot_elevator` | `logistics.ts#deliverySlotsForDest`, `deliveryWithinHours` | source-verified |
| Out-of-hours returns `OUT_OF_HOURS` with `enablingTool: schedule_delivery` | `logistics.ts#schedule_delivery` | source-verified |
| Capacity check counts farm bookings + NPC occupancy | `logistics.ts#schedule_delivery`, `#bookedDeliveryBu`, `#competitorQueueBuForDay` | source-verified |
| Overbooked day returns `SLOT_FULL` + `nextAvailableDay` | `logistics.ts#schedule_delivery` | source-verified |
| NPC occupancy is a per-day constant roster pool (not day-varying) | `competitor-arena.ts#competitorQueueBuForAbsoluteDay`, `#competitorElevatorQueueUnits` | source-verified |
| Slots mirror the farm reservation | `logistics.ts#withFarmSlotReservation`, `competitor-arena.ts#elevatorSlots` | source-verified |
| Wet grain acceptance gate | `elevator.ts#assertLotSaleable` → `elevatorMoistureDisposition` | source-verified |
| 7-day rolling window wraps the year boundary with unique ids | `competitor-arena.ts#elevatorSlots`; `tests/unit/entity-readiness/workers-elevator-buyer.test.ts` EB-12 | source-verified; committed-artifact |

## Gate trace

- **Exposed:** `get_elevator_slots`, `schedule_delivery`, `haul_load`, `settle_elevator`, `get_elevator_matrix` in `logisticsToolEntries` / `foundationToolEntries`.
- **Reachable:** book (`schedule_delivery` in M/A/E morning/afternoon) → haul (`haul_load`) → settle (`settle_elevator`). All phase `M/A/E`.
- **Executed:** booking validates slot window + capacity, writes a `delivery` scheduled item and mirrors it onto `elevatorSlots[].farmBookedUnits`.
- **Effective:** capacity = published 5,000 bu/day; overbooking yields `SLOT_FULL`; out-of-hours yields `OUT_OF_HOURS`; severe moisture yields `ELEVATOR_REJECTED` with `manage_storage/dry_batch`.
- **Observable:** observation publishes `operatingHoursPerDay`, `deliverySlots`, `slots`, `queueWaitHours`, `handlingCentsPerBu`, `enablingTool`; error payloads name the next tool.
- **Settled/durable:** slot reservation survives the daily refresh (EB-12 committed test), round-tripped through `state.scheduled`.
- **Repeatable:** a second booking the same day sees the reduced remaining capacity.

## Verdict

**Functional.** Hours, capacity ceiling, slot contention with NPCs, and the severe-moisture gate are all wired. Caveat (documented as observation, not a finding): NPC occupancy is a constant per-day roster pool rather than a day-varying queue (`competitorQueueBuForAbsoluteDay` ignores the absolute day). The `day` filter on `get_elevator_slots` is unreachable (`ELEV-L1`).
