# Stage 4 — Choice (routing around contention)

When NPCs take capacity, can the agent see the alternatives and use a documented
enabling tool instead of being permanently blocked?

## Outcome

**Functional for the elevator family; partially functional for contractors
(source-verified).**

- **Elevator**: the agent can rank alternative receivers with
  `get_elevator_matrix`, read `remainingCapacityBu` per receiver, and book a
  different receiving band (processor, co-op, feed mill, food hub, direct CSA)
  that has no NPC queue; `schedule_delivery` also publishes `nextAvailableDay`
  on a `SLOT_FULL` refusal. The shared `elevator`/`spot_elevator` band still
  keeps a reserved farm share (1000 bu/day on the shipped catalog), so the
  channel is never fully closed.
- **Contractor**: `get_contractor_market` exposes eight weeks per service with
  `remainingCapacityPct` and `availableCrewDays`; `hire_contractor` accepts a
  future window (`bookOnly` / `startDay`) and `get_competitors` /
  `get_contractor_market` publish `nextAvailableWeek`. Because the immediate
  `bookContractor` gate does not apply NPC share (NPC-01), the *published*
  alternative and the *accepted* immediate booking disagree; the agent can
  still route around by booking a future window, but the recovery hint points
  to a week computed from a stricter gate than the one that would accept an
  immediate booking.

## Evidence matrix

| Field | Detail |
|---|---|
| Public tool / action | `get_elevator_matrix`, `get_elevator_slots`, `get_shared_market`, `get_contractor_market`, `get_competitors`, `schedule_delivery` (with `dest`), `hire_contractor` (`bookOnly`/`startDay`), `haul_load`, `end_day`/`end_phase` |
| Registration / availability predicate | All read tools are `phase: '*'`, `readOnly: true`. `schedule_delivery` accepts any `dest` resolved by `canonicalDeliveryDest`; `hire_contractor` rejects same-day `startDay` and requires a field. |
| Handler | `logistics.ts#getElevatorMatrix`, `receivingDestinationCapacities`, `scheduleDelivery`, `scheduleHaulBooking`; `machinery.ts#getContractorMarket`; `machinery/hire-contractor.ts#hireContractor`; `foundation.ts#sharedMarketReport` |
| Engine mutation | Routing writes only the chosen destination/scheduled row; `end_day`/`end_phase` advance the clock so a future week becomes current |
| Exact symbols | `logistics.ts#remainingReceivingBu`, `receivingDestinationCapacities`, `SHARED_ELEVATOR_RECEIVING_KEYS`, `competitorQueueBuForDay`; `contractor-capacity.ts#contractorAvailableCrewDays`, `nextWeekWithCapacityFor`; `machinery.ts#getContractorMarket` (uses `nextAvailableWeek`); `hire-contractor.ts#contractorContext`, `nextAvailableWeekForService` |
| Scheduler / Night caller | Booking rows are processed by the Night scheduler; the delivery slot mirror keeps farm reservations aligned with the arena slot ids |
| Persisted state and invariants | Accepted future bookings persist as `contractor_booking` rows (year- and field-scoped, non-reusable ids); accepted deliveries persist as `delivery` rows and mirror into `farmBookedUnits` |
| Observation / alert | `SLOT_FULL` carries `npcBookedBu`, `capacityBu`, `nextAvailableDay`; `CONTRACTOR_UNAVAILABLE` carries `nextAvailableWeek`; observation `elevator` slice exposes `availableUnits` and owner rows |
| Ledger / NAV settlement | Chosen receiver changes the realized price/freight/queue cost; a future contractor booking locks the cost only when confirmed |
| Evidence class | `source-verified` |

## Recovery path detail

- **Elevator, same day**: `get_elevator_matrix` lists each buyer's
  `remainingCapacityBu` (the three-term formula: capacity − farm bookings − NPC
  queue). The NPC queue is 0 for non-shared receivers, so switching `dest`
  unlocks the full band (processor 8000, co-op 6000, feed mill 6000, etc.).
- **Elevator, later day**: a `SLOT_FULL` refusal from `schedule_delivery`
  includes `nextAvailableDay`; `scheduleHaulBooking` does the same. Because
  NPC occupancy is a calendar fact (constant per day), a later day only helps
  against the farm's own bookings, not the NPC queue.
- **Contractor, later week**: `get_contractor_market` publishes the eight-week
  strip with `remainingCapacityPct`; the `bookOnly`/`startDay` path pre-checks
  `contractorAvailableCrewDays`. A `CONTRACTOR_UNAVAILABLE` refusal carries
  `nextAvailableWeek`.
- **Contractor, current week**: `hire_contractor` immediate path validates only
  against farm-only capacity, so the agent is *less* constrained at accept time
  than the published quote claims — a quoting error, not a dead end.

## Gate check

| Gate | Result |
|---|---|
| Exposed | Pass |
| Observable and recoverable | Pass — every contention notice names an alternative; the contractor quote/gate mismatch is tracked as NPC-01 |

## Findings touched

- **NPC-01** (High): route-around is documented, but the immediate gate does not
  match the published quote it is meant to enforce.
- **NPC-02** (Low): resolved — the matrix, buyer ranking and settlement queue
  all now include the NPC occupancy term.

---

## Implementation status (2026-12-31)

**Fully functional after remediation.** The published contractor quote and the
immediate `hire_contractor` gate now agree because NPC-01 is fixed; refusals
publish `remainingCapacityPct` beside `nextAvailableWeek`. NPC-02 remains
resolved. See [findings-and-fixes.md](findings-and-fixes.md).
