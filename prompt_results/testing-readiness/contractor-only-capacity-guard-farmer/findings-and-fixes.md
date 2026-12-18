# Findings and fixes - contractor-only capacity-guard farmer

Ranked by severity. Prior-report leads are treated as leads only; resolved ones
are noted once and not re-reported.

## 1. HIGH - Contractor-only planting is a dead end: booked contractor crew-days cannot dispatch a plant order

- Evidence class: source-verified; runtime partially probed.
- `src/farmbench/tools/registry-work-order-planting.ts:2157` creates a normal
  operation work order; `contractorBookingId` is only stored as
  `effectData.bookingId` (`:2110-2143`). The scheduler never reads
  `bookingId` (only type declarations at
  `src/farmbench/engine/scheduler/work-orders.ts:202,246`), and
  `src/farmbench/tools/registry/field-work.ts:296` states "Hiring crew does not
  remove the operator requirement."
- Runtime: a plant hire booked fine (4 crew days, 3,270c/acre, 130,800c
  locked), but `plant_field` with the booking id was refused by the booking
  window and then a cold seedbed; on a zero-machine farm the order would still
  queue for a machine/operator.
- Why it matters: the prompt's contractor-only premise fails for the most
  important operation - an agent with no machinery cannot plant a crop even
  when contractor capacity is available.
- Fix: either give the scheduler a contractor capacity source (see finding 2)
  and honour `effectData.bookingId` by binding a virtual contractor machine/
  operator for that window, or have the booked plant path settle the field
  effect directly in `plant_field` once the booking window is open (like the
  immediate till/harvest handlers), refusing if the booking id is unknown or
  not for `plant`/`drill`.
- Positive regression: zero-machine session, book plant for day N, advance to
  N, `plant_field` with the booking id creates a stand and consumes the
  booking.
- Negative regression: an unknown or already-used booking id still refuses.

## 2. MEDIUM - Contractor crew-days are not scheduler capacity, so `get_action_capacity` never shows them

- Evidence class: source-verified + runtime-probed.
- `src/farmbench/engine/scheduler/capacity.ts:343` `capacityResourcesForState`
  derives crew/machines/trucks from hands and the owned fleet; the file has no
  contractor reference. `get_action_capacity` was byte-identical before and
  after a 4-crew-day booking.
- Why it matters: `lat.md/machinery-labor.md:87` points at
  `scheduler#Capacity` for how contractor crew-days are consumed, but they are
  not; the alternate path exists only as in-handler effects.
- Fix: extend `CapacityResources` (or a sibling readout) with
  `contractorCrewDays` from `contractorAvailableCrewDays` for the current week
  and publish it in `get_action_capacity`; either wire it into
  `schedulableCrewSlots` for contractor-bound orders or amend the doc to say
  contractor work is an immediate handler path.
- Positive regression: a booked contractor window raises the published
  contractor slot readout without raising owned machine slots.
- Negative regression: owned-fleet capacity is unchanged by a booking.

## 3. MEDIUM - `get_contractor_rate` is unusable through the validated dispatcher

- Evidence class: runtime-probed.
- `src/farmbench/tools/registry/markets.ts:297` registers it and the handler
  reads `service`/`operation` (`:305-306`), but its generated schema
  (`src/farmbench/tools/input-schema-fallbacks.ts`) has no `service` key, so a
  play call with `service` returned `VALIDATION_ERROR: must NOT have additional
  properties`. Only `get_shared_market` declares `service` (`:279`).
- Why it matters: an advertised read tool cannot be invoked with the argument
  it documents; agents fall back to `get_contractor_market` or hire responses.
- Fix: add `service` (and `operation`) to the fallback key set for
  `get_contractor_rate` (e.g. a `CONTRACTOR_BOOKING_HANDLER_ARG_KEYS` entry), or
  fold the tool into `get_contractor_market`.
- Positive regression: `get_contractor_rate {service:'combine_harvest'}` returns
  `OK` with a rate equal to `get_contractor_market`'s week-0 combine quote.
- Negative regression: an unknown service returns `UNKNOWN_SERVICE`.

## 4. INFO - Booked hire moves no cash until the due day

- Evidence class: source-verified + runtime-probed.
- `hire_contractor`'s booked branch appends a scheduled item (`amountCents =
  lockedCostCents`) and moves no cash; `coop-system.ts#settleDueContractorBookings`
  posts it on the due day, and `settleBookingForfeiture` charges 25% on cancel.
  The booking is already listed by `get_upcoming_obligations`
  (`finance/obligations-night.ts:53,126`), so the liability is visible there.
- Why it matters: the hire response shows `lockedCostCents` and a penalty but
  not that cash has not moved yet; a reader could mistake it for a paid cost.
- Fix: add `cashPosted: false` and `settlesOnDay` to the booked response.
- Positive regression: after the due day, cash moves once by the locked cost.
- Negative regression: cancelling before the due day charges only the penalty.

## Checks that held

- Quotes are state-derived; below-quote offers are refused and above-quote
  offers are echoed as ignored.
- The crew-day pool is per service, seeded and finite; `CONTRACTOR_UNAVAILABLE`
  names a week verified to absorb the requested crew-days.
- Standing adjusts the allocated share but is capped by physically free
  crew-days.
- Cancellation charges the published 25% once, removes the booking and docks
  standing 3; a replay is `UNKNOWN_BOOKING`.
- Immediate till applied the real tillage handler, persisted a completed order
  with null machine/operator ids, and charged no fuel or wear.
- Truck slots still come only from the serviceable owned fleet, and one truck
  cannot bind two live haul orders.

## Resolved prior lead

- Synthetic contractor orders with `machineId/operatorId: 'CONTRACTOR'` are no
  longer persisted; the completed order uses null ids and the invariant accepts
  it (runtime-probed).
