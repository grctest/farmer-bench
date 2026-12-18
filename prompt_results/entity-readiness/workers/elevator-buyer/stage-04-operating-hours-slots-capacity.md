# Stage 4 — Operating hours, slots and capacity (the buyer's schedule)

**Gate:** `ELEVATOR_OPERATING_HOURS_PER_DAY` bounds receiving; `get_elevator_slots` publishes real, finite slots contested with NPC farms; `buyerDispositionForMoisture` gates wet grain; a slot cannot be double-booked or caller-forged; out-of-hours or dry-slot delivery is rejected with a specific, recoverable code.

**Assessment: Functional with drift** — all gates are live; NPC bookings are coarse and the two slot reads disagree (ELEV-L2).

## Evidence matrix

| Check | Evidence | Class |
|---|---|---|
| Operating hours constant live | `elevator.ts#ELEVATOR_OPERATING_HOURS_PER_DAY = 10` (`:44`); consumed in `elevatorQueueThroughput` (`:572`), matrix buyer terms (`logistics.ts:510`), `work-order-planning.ts:590`, observation (`:1970`) | source-verified |
| Phase receiving slots | `markets.json:35` `spot_elevator.delivery_slots = ['morning','afternoon']`; `logistics.ts#deliverySlotsForDest:242`, `#deliveryWithinHours:263`; `OUT_OF_HOURS` with `enablingTool: schedule_delivery` (`schedule_delivery` :1313–1325, `scheduleHaulBooking` :660–675) | committed-artifact + source-verified |
| Real finite slots / NPC contention | `competitor-arena.ts#elevatorSlots:110–149` creates 7 daily slots of 5,000 units with `ownerId`; seeded at opening (`:165`), advanced daily (`:172–177`); `get_elevator_slots` reports them | source-verified |
| Wet-grain gate | `elevator.ts#buyerDispositionForMoisture = elevatorMoistureDisposition` (`:384`, `:509`); `assertLotSaleable:446` returns `manage_storage`/`dry_batch`; `settle_elevator` → `ELEVATOR_REJECTED` (`:1473`) and `sell_spot` inline reject (markets-tool-sell-spot.ts:505–529) | source-verified |
| No double-booking / forgery | `schedule_delivery` sums `bookedDeliveryBu + competitorQueueBuForDay + bushels > capacity` → `SLOT_FULL` with `nextAvailableDay` (`:1346–1377`); `bookedDeliveryBu` reads persisted `state.scheduled` only (`:529–545`); no caller capacity argument | source-verified |
| Slot-read disagreement / coarse NPC | `foundation.ts#elevatorSlotReport.availableUnits = capacity - booked` (`:1023–1032`) vs `observe-views.ts:1960` subtracts `farmBookedUnits`; `elevatorSlots` assigns same `bookedUnits` to all 7 days | source-verified → **ELEV-L2** |

## Complete trace

- **Public tool/action + schema:** `get_elevator_slots` (`*`, competitors), `schedule_delivery` (`M/A/E`, logistics; `bushels`/`qty`, `deliveryDay`, `dest`/`destination`), `get_elevator_matrix` (`*`, read-only), `settle_elevator` (`M/A/E`).
- **Registration / availability predicate:** slot read phase `*`; booking tools `M/A/E`, so night/reflection cannot book; capacity gates inside the handler, not in `availableToolsForState`.
- **Handler:** `invokeE2('get_elevator_slots')` → `elevatorSlotReport`; `schedule_delivery.invoke` → hours + capacity checks → `withFarmSlotReservation` persists a `kind:'delivery'` scheduled row; `scheduleHaulBooking` adds the same checks for haul work orders.
- **Engine mutation:** `state.scheduled` delivery booking; `state.competitors.elevatorSlots[].farmBookedUnits` mirror; no cash moves at booking.
- **Scheduler/Night caller:** `createCompetitorSystem` refreshes slots daily; `withFarmSlotReservation` preserves farm reservations across the refresh (`competitor-arena.ts:134–146`).
- **Persisted state & invariants:** slots survive the day/year boundary via `SLOT-<year>-<day>` ids; `nextDeliveryId` avoids id collisions (`logistics.ts:576–587`).
- **Observation/alert:** `observe-views.ts` elevator slice publishes `operatingHoursPerDay`, `deliverySlots`, `handlingCentsPerBu`, `queueDays` and `enablingTool: get_elevator_slots`; `observe-alerts.ts:3274` warns on a fully booked slot with `get_elevator_slots`.
- **Ledger/NAV settlement:** none at booking; freight posts at `haul_load`, handling at haul completion, sale at `settle_elevator`.
- **Exact source symbols:** `ELEVATOR_OPERATING_HOURS_PER_DAY`, `deliveryWithinHours`, `ELEVATOR_DAILY_BU_CAP`, `receivingCapacityBu`, `competitorQueueBuForDay`, `elevatorSlotReport`, `assertLotSaleable`, `buyerDispositionForMoisture`.

## Verdict

Hours, finite slots, NPC contention, the moisture gate and overbooking refusal are all present and consequential. The two Low drifts are the identical per-day NPC booking and the differing `availableUnits` between `get_elevator_slots` and the observation slice (ELEV-L2). Fix and regressions: [findings-and-fixes.md#elev-l2--low](findings-and-fixes.md#elev-l2--low).
