# Capacity, reputation, work-order settlement, dead ends

Docs: `lat.md/scheduler.md#Capacity`, `#Work orders`;
`lat.md/community-welfare.md#Counterparty reputation`;
`lat.md/machinery-labor.md#Contractor capacity`, `#Crew capacity caveat`.
Source: `src/farmbench/engine/scheduler/capacity.ts`,
`src/farmbench/engine/contractor-capacity.ts`,
`src/farmbench/engine/reputation.ts`, `src/farmbench/engine/community.ts`,
`src/farmbench/tools/registry/machinery/hire-contractor.ts`,
`src/farmbench/tools/registry-work-order-planting.ts`,
`src/farmbench/engine/crop-completion.ts`,
`src/farmbench/engine/crop-operations.ts`.

## Scheduler capacity does not include contractor crew-days - source-verified + runtime-probed

`capacityResourcesForState` (`capacity.ts:343`) derives crew from
`1 + employed hands` (`:389`), machines from the serviceable delivered fleet
(`:372-394`) and trucks from serviceable trucks only (`:398`). A grep of
`capacity.ts` for "contractor" returns nothing: contractor crew-days are never
folded into `CapacityResources`, and `phaseCapacity` (`:457`),
`availableCrewHours` (`:598`), `schedulableCrewSlots` (`:766`) and
`overheadReserveHoursForState` (`:514`) all read that same structure.

Runtime: `get_action_capacity` on seed 1 before and after a 4-crew-day booked
spraying hire was identical (`crew: 1`, `machines: 10`, `trucks: 1`,
`schedulableCrew: 1`). The booking consumed a contractor pool, not a scheduler
slot.

`lat.md/machinery-labor.md:87` says "See [[scheduler#Capacity]] for how the
resulting crew days are consumed", but no such consumption exists - contractor
work is executed inside the `hire_contractor` handler, not dispatched by the
scheduler.

## Truck-slot bounds - source-verified

Truck slots follow the serviceable truck fleet only (`capacity.ts:395-398`), and
`truckDoubleBookingRefusal` (`:268`) refuses binding one truck to a second live
haul order with `TRUCK_DOUBLE_BOOKING_CODE`. Contractor trucking is
recorded-only and does not add a truck slot, so the owned-fleet bound still
applies to hauling.

## Reputation - source-verified + runtime-probed

`adjustReputation` (`reputation.ts:196`) moves the per-counterparty score
(bounded 0..100), and `reputationPriceMultiplier` (`:103`) /
`reputationTermsMultiplier` (`:109`) price trust. Contractor capacity uses
`contractorAllocationFactor` = `0.8 + score/250` (`contractor-capacity.ts:522`)
inside `reputationAdjustedContractorCapacityPct` (`:535`), and
`contractorAvailableCrewDays` (`:464`) caps the result at the physically free
crew-days - standing changes allocation, never headcount.
`get_reputation {counterpartyId:'contractor'}` returned score 50 (neutral) at
opening and 49 after one honoured hire (+2) and one cancellation (-3).
`adjustNeighbourStanding` (`community.ts:550`) is the parallel neighbour store.

## Work-order settlement - runtime-probed

- Immediate contractor till on F-001 returned `OK` with `machineId: null`,
  `wearHours: 0`, `fuelCents: 0` and cost 103,600c (2,590c/acre x 40 acres).
- `get_work_orders` then showed `WO-001-C`, operation `till`, status
  `complete`, `machineId: null`, `operatorId: null`.
- Harvest/spray ride the same completion handlers as owned work:
  `applyCropWorkOrderCompletion` (`crop-completion.ts:1738`) and
  `applySprayWorkOrder` (`crop-operations.ts:1339`); till/tiling use
  `applyFieldOperationCompletion` (`crop-operations.ts:1596`).

The prior report's HIGH lead - synthetic orders with `machineId: 'CONTRACTOR'`
rejected by `assertWorkOrders` - is **resolved**: the synthetic completion
orders are local inputs and are not persisted, and the persisted completed order
uses null ids, which the invariant accepts.

## Dead end: contractor-only planting cannot run - source-verified (runtime not fully re-probed)

`plant_field` creates an operation work order through
`createOperationWorkOrder` (`registry-work-order-planting.ts:2157`), and a
`contractorBookingId` is only written into `effectData.bookingId`
(`:2110-2143`). The scheduler never reads `bookingId` (grep: only type
declarations in `scheduler/work-orders.ts:202,246`), and the tool description
states "Hiring crew does not remove the operator requirement"
(`field-work.ts:296`). With no owned machine/operator, the order stays queued -
contractor crew-days cannot dispatch it.

Runtime path checked: a booked plant hire is real (4 crew days, 3,270c/acre,
130,800c locked, week 0 at 88.46% remaining), and `plant_field` with that
booking id was reachable but refused first by `BOOKING_WINDOW_CLOSED` and then
by `COLD_SEEDBED_ZERO_YIELD`; a zero-machine farm would still need a runnable
machine/operator pair afterwards. The dead end itself is therefore established
from source, not from a completed runtime season.

## Verdict

- quote/book/cancel/reputation: **guarded**
- contractor crew-days as scheduler capacity: **not implemented**
- work-order settlement: **guarded** (null-id completed order passes invariants)
- contractor-only planting: **dead end** (needs owned machine + operator)
