# Stage 3 - Public view versus real slots (`npc-hansen` in the shared elevator)

**Fixed context (recorded, not probed):** seed `1`; ruleset `realism_v1`; opening `standard` (`CANONICAL_OPENING_ID`); horizon 365 days / 1 crop year / 1,460 ticks. No runtime probe was authorized or performed; no tests or check chain were run.

**Evidence classes:** *source-verified*, *committed-artifact*, *runtime-probed* (none), *historical*.

## Verdict: not functional - the shared elevator is 100% pre-booked every day

The design intends the NPC arena to contest the farm's elevator slots and contractor capacity. In current source the four catalog competitors declare `35 + 20 + 55 + 10 = 120%` of one elevator day, `elevatorSlots` sums that to 6,000 and clamps each of the seven slots to `5,000`, exactly the published receiving capacity of the `elevator`/`spot_elevator` receivers. `competitorQueueBuForDay` then subtracts those `5,000` units from every destination. Consequence: for any positive load, `schedule_delivery` and `scheduleHaulBooking` (hence `sell_spot` with `scheduleHaul:true` and `haul_load` for a same-day booking) always return `SLOT_FULL` at the shared elevator. Only a booking made for a day outside the rolling 7-day window (day+7 or later, where the NPC queue is not yet visible) can succeed, which is an inconsistency rather than a capacity model. `get_elevator_matrix` still reports the full 5,000 bu as remaining because `remainingReceivingBu` ignores NPC bookings. The farm-slot mirror is increment-only, and the invariant does not check `bookedUnits + farmBookedUnits <= capacityUnits`.

## Intent read from the design docs

- `lat.md/marketing-channels.md` ("Elevator and freight"): each ranked buyer owns a distinct receiving key with its own band from `receiving.json`; `remainingReceivingBu` and `receivingDestinationCapacities` expose free capacity per destination so a second truck can route to a receiver that is not full.
- `lat.md/machinery-labor.md` ("Contractor capacity"): custom work is a physical pool; `bookContractor` never lets a price create crews and returns `CONTRACTOR_UNAVAILABLE` with a verified `nextAvailableWeek`.
- `lat.md/events-markets.md` ("Supply shocks and competitors"): competitors share market, labour, contractor and elevator capacity; `publicCompetitorRows` copies rows so callers cannot mutate the arena.
- `lat.md/state-model.md` ("Core and extensions"): `competitors` is an optional extension, canonically omitted when absent.

## Evidence matrix

| Gate | Claim | Verdict | Evidence class | Exact symbol |
|---|---|---|---|---|
| Exposed | Delivery tools are registered once: `haul_load` (18), `schedule_delivery` (54), `get_elevator_matrix` (54.25), `get_elevator_slots` (137), `get_shared_market` (136), `get_competitors` (112) | verified | source-verified | `src/farmbench/tools/registry/logistics.ts#logisticsToolEntries`; `foundation.ts#foundationToolEntries`; `advanced-systems.ts#advancedSystemsToolEntries` |
| Reachable | Booking tools are phase `M/A/E`; matrix/slots are `'*'`; no prerequisite domain blocks them | verified | source-verified | `logistics.ts` entries; `foundation.ts` entries |
| Executed | `competitorQueueBuForDay` is actually called by the booking and queue paths | verified | source-verified | `logistics.ts` call sites 469, 560, 677, 1347, 1357 |
| Effective | NPC bookings reduce bookable farm space | verified | source-verified | `schedule_delivery` gate (lines 1346-1379); `scheduleHaulBooking` gate (lines 676-693) |
| Effective | Some farm capacity remains at the shared elevator | **no: 0 bu** | source-verified + committed-artifact | sum of `contractor_capacity_pct` 120% -> `min(5000, 6000) = 5000`; `elevator`/`spot_elevator` band `5000` |
| Effective | NPC contractor share constrains real contractor bookings | **no** | source-verified | `src/farmbench/engine/contractor-capacity.ts#bookContractor` has no arena input |
| Observable | Slot state is disclosed to the agent | verified (partial) | source-verified | `observe-views.ts` elevator slice; `observe-alerts.ts` queue alerts; `foundation.ts#elevatorSlotReport` |
| Observable | Remaining-capacity readouts agree with the booking gate | **no** | source-verified | `logistics.ts#remainingReceivingBu` omits `competitorQueueBuForDay` |
| Settled / durable | Farm reservation is mirrored and survives the daily refresh | verified (partial) | source-verified | `#withFarmSlotReservation`; `competitor-arena.ts#elevatorSlots` preserves `prior.farmBookedUnits` |
| Settled / durable | Farm reservation is released on consumption/cancel/miss | **no** | source-verified | only writer is `#withFarmSlotReservation`; `crop-haul.ts` and `market-system.ts#applyDeliveryWindowMisses` remove the scheduled item only |
| Invariants | `bookedUnits + farmBookedUnits <= capacityUnits` | **not checked** | source-verified | `invariants-advanced-systems.ts#assertCompetitors` checks each field separately |
| No double-booking | One authority for slot occupancy | **no** | source-verified | aggregate `bookedUnits` + separate `farmBookedUnits` + scheduled deliveries |

## Complete trace

| Trace element | Detail | Evidence class |
|---|---|---|
| Public tool / action and exact schema | `schedule_delivery` (`action: schedule_delivery`, args `dest`/`destination`, `deliveryDay`, `bushels`/`qty`); `haul_load` (`action: haul`); `sell_spot` with `scheduleHaul`/`schedule_haul`; read-only `get_elevator_matrix`, `get_elevator_slots` (optional `day`/`dayIndex`), `get_shared_market` (optional `service` aliases), `get_competitors`. | source-verified |
| Registration and availability predicate | `logisticsToolEntries` entries 18 / 54 / 54.25; foundation entries 136 / 137; advanced entry 112. `schedule_delivery` and `haul_load` are `M/A/E`; reads are `'*'`. No `prerequisite` on the competitor reads. | source-verified |
| Handler | `schedule_delivery.invoke` -> capacity gate; `scheduleHaulBooking` -> `createOperationWorkOrder` + optional `activateOperationWorkOrder` + `withFarmSlotReservation`; `haul_load` -> `rankHaulDestinations` + `unifiedReceivingQueue`; `get_elevator_matrix` -> `rankHaulDestinations` + `unifiedReceivingQueue` + `remainingReceivingBu`. | source-verified |
| Engine mutation | `schedule_delivery` appends a `kind:'delivery'` scheduled item and adds `bushels` to the matching slot's `farmBookedUnits` (capped by the slot capacity). `scheduleHaulBooking` adds the booking then creates/activates a haul work order. `haul_load` moves the lot to buyer storage and consumes the booking. | source-verified |
| Scheduler / Night caller | `src/farmbench/engine/scheduler/index.ts#createSchedulerSystem` dispatches the haul order; `src/farmbench/engine/market-system.ts#applyDeliveryWindowMisses` removes a missed delivery and posts standing/penalty; `src/farmbench/engine/crop-haul.ts` removes the fulfilled booking. | source-verified |
| Persisted state and invariants | `SharedElevatorSlotState {id, elevatorId, day, capacityUnits, bookedUnits, farmBookedUnits?, ownerId?}`; `assertCompetitors` bounds each field to `capacityUnits` but not their sum. | source-verified |
| Observation / alert | `observe-views.ts` elevator slice: `availableUnits = capacityUnits - bookedUnits - farmBookedUnits`, `bookedUnitsByOwner`, `enablingTool: get_elevator_slots`; `observe-alerts.ts` emits one `elevator:queue:<slotId>` alert per fully booked slot, capped at `MAX_ELEVATOR_QUEUE_ALERTS = 5` per day. | source-verified |
| Ledger / NAV settlement | Freight (`freightCostCents`), queue idle cost (`queueIdleCostCents`), handling/drying/grade at settlement; the slot occupancy also feeds the score-time NAV adjustment (stage 4). No ledger posting for NPC NAV. | source-verified |
| Exact source symbols | `src/farmbench/engine/competitor-arena.ts#elevatorSlots`; `src/farmbench/tools/registry/logistics.ts#competitorQueueBuForDay`, `#remainingReceivingBu`, `#scheduleHaulBooking`, `#withFarmSlotReservation`; `src/farmbench/engine/state/invariants-advanced-systems.ts#assertCompetitors` | source-verified |

## Arithmetic (seed `1`, default catalog)

- `competitorBookedUnits`: `npc-hansen 1750`, `npc-orchard 1000`, `npc-prairie 2750`, `npc-willow 500`; sum `6000`.
- Slot `bookedUnits = min(5000, 6000) = 5000` for each of the seven days; `capacityUnits = 5000`.
- Receiving bands: `elevator 5000`, `spot_elevator 5000`, `coop_contract 6000`, `processor 8000`, `feed_mill 6000`, `food_hub 4000`, `direct_csa 2000`.
- Residual farm room: elevator/spot `0`; coop/feed mill `1000`; processor `3000`; food hub/direct CSA `0`. For any positive load above the residual, the gate refuses.
- `get_competitors` applies `farmContractorSharePct = 100/(100+120) = 45.45%` to the displayed contractor capacity; `get_shared_market` and `bookContractor` do not.

## Findings

- **NH-07 (Critical)** - NPC elevator bookings saturate every shared slot (6,000 declared, clamped to 5,000 = capacity), permanently blocking same-day elevator/spot receiving and therefore `schedule_delivery`, `scheduleHaulBooking` (`sell_spot scheduleHaul`) and `haul_load` at the principal buyers. Fix: `src/farmbench/engine/competitor-arena.ts#elevatorSlots` - allocate per-owner slots (or cap the NPC aggregate at a published share below `ELEVATOR_DAILY_CAPACITY_UNITS`) so the sum cannot reach 100% of one receiving day; keep `ownerId` consistent with the units it labels.
- **NH-08 (High)** - `get_elevator_matrix` / `rankHaulDestinations` / `receivingDestinationCapacities` publish remaining capacity that ignores NPC bookings, so the matrix recommends a receiver the booking gate then refuses. Fix: `src/farmbench/tools/registry/logistics.ts#remainingReceivingBu` subtract the same `competitorQueueBuForDay(state, day)` (and farm slot reservation) the gate uses, or route every read through one shared `availableReceivingBu` helper.
- **NH-10 (High)** - the farm slot mirror is increment-only (`withFarmSlotReservation` is the only writer; deliveries consumed by `crop-haul.ts` or dropped by `applyDeliveryWindowMisses` are never released) and the invariant allows `bookedUnits + farmBookedUnits > capacityUnits`, so slot state can drift to a double-booked window. Fix: release the reservation in the delivery-consumption and window-miss paths (or derive `farmBookedUnits` from `state.scheduled` on every refresh) and extend `assertCompetitors` with the combined bound.
- **NH-13 (Medium)** - `competitorQueueBuForDay` is destination-agnostic: the same elevator queue is subtracted from `processor` (8,000), `coop_contract` (6,000), `feed_mill` (6,000), `food_hub` (4,000) and `direct_csa` (2,000), and it is added to every buyer's queue estimate. `competitorArenaSummary.elevatorCapacityUnits` (7 x 5,000) is also fed to `clearSharedMarket` as one day's capacity. Fix: scope NPC bookings to the elevator receiving keys (or to the arena's `sharedMarketId`) and use one day's capacity in the shared-market clearing.
- **NH-14 (Medium)** - each slot carries one rotating `ownerId` while its `bookedUnits` is the aggregate of all owners; `npcContractorCapacityPct` publishes `120` (unbounded by competitor count x 100), and `bookedUnitsByOwner` shares are computed against the 6,000 declared total rather than actual slot occupancy. Fix: make a slot's owner and units agree (one owner per slot) or label the row `npc-aggregate`, and cap/summarise the aggregate share.
- **NH-19 (Low)** - `FarmState.contractorCapacityPct` has no writer anywhere; `get_competitors` defaults it to `100`, so `shareArenaCapacity` derives the farm share from a constant and the `CONTRACTOR_UNAVAILABLE` notice in `market-system.ts` can never fire. Fix: write it at opening from a real authority or remove it.

Committed-artifact note: `tests/unit/contractmarket-fixes-elevator-slots.test.ts` expects a 100-bu booking on day 3 to return `OK`, `tests/standing-pricing.test.ts` expects slot 0 `bookedUnits = 5000`, and `tests/unit/entity-readiness/workers-neighbour-farmer.test.ts` expects a zero-capacity first owner to book `0`; under current source those three expectations cannot all hold. This is dated evidence of contradictory intent, not proof of current runtime behaviour. Runtime behaviour is **not re-probed**.
