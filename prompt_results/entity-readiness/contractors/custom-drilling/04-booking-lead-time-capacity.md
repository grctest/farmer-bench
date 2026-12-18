# Stage 4 — Booking, lead time and capacity

Run basis: see [README.md](README.md). **Not runtime-probed.**

## Verdict: Partial

The booking handler validates the field, phase, acreage, crew-day formula and offered rate, and it
persists a complete booking record. Capacity is checked against one week only, the scan is eight
weeks rather than nine, and the booking is not a prerequisite for the enabling plant.

## Evidence matrix

| Check | Source evidence | Class | Result |
| --- | --- | --- | --- |
| Scans nine weeks through `nextWeekWithCapacity` | `src/farmbench/tools/registry/machinery/hire-contractor.ts` uses `nextWeekWithCapacityFor` with `offset < 8`; `src/farmbench/engine/contractor-capacity.ts#bookContractor` builds eight candidate quotes; `nextWeekWithCapacity` has no drill caller | source-verified | **Fail** — CD-06 |
| Rejects a nonexistent `fieldId` | handler: `UNKNOWN_FIELD` when `state.fields.find(...) === undefined` | source-verified | Pass |
| Rejects phases outside M/A/E | `hireContractorToolEntry.tool.phase = 'M/A/E'`; dispatcher `isToolAvailableInPhase` returns `PHASE_NOT_ALLOWED` | source-verified | Pass |
| Enforces integer acres | `requestedAcres` must be a safe integer > 0 and ≤ `field.acres`; default is `field.acres` | source-verified | Pass |
| Whole-field acreage is authoritative | after validation the handler sets `acres = field.acres`; a smaller requested value is discarded (the response reports the authoritative acres, not `ignoredArgs`) | source-verified | Pass with a disclosure gap |
| `crewDays = max(1, ceil(acres/10))` | handler (future and immediate branches) | source-verified | Pass |
| A higher offer cannot create capacity | `bookContractor` ignores `offeredRateCents`; the handler refuses below-quote and echoes above-quote as `ignoredArgs` | source-verified | Pass |
| 0% remaining is a specific, non-destructive `CONTRACTOR_UNAVAILABLE` | `bookContractor` returns `{ok:false, code:'CONTRACTOR_UNAVAILABLE', nextAvailableWeek, remainingCapacityPct}`; `contractorRate` would throw `RangeError('CONTRACTOR_UNAVAILABLE')` at ≤ 0 but every live call site guards it | source-verified | Pass (the rejection does append a notice) |
| Successful booking persists week/field/acres/service/locked cost | `ScheduledItemState {id, dueDay, dueYearIndex, kind:'contractor_booking', amountCents, productId, quantity, supplierId, acres, weekIndex, ratePerAcreCents, contractorSpec}` | source-verified | Pass |
| Enabling `plant_field` consumes the persisted booking rather than caller-forged values | `#contractorBookingForPlanting` resolves the id in `state.scheduled` and checks field/service/window/reuse; but the booking is optional, the check runs at order creation only, and the zoned path re-reads a different alias | source-verified | **Partial** — CD-12, CD-13 |
| Capacity checked for the whole booked window | `bookContractor` is called with the full `crewDays` against `weekIndex = startWeek`; the persisted item is later split across `startDay..endDay` weeks by `bookedCrewDaysForWeek` | source-verified | **Fail (under-check)** — CD-08 |

## Full trace

1. **Tool/action.** `hire_contractor` (`machinery`, phase `M/A/E`).
2. **Schema.** Generated from `fallbackArgKeysFor('hire_contractor')` plus required alternatives
   `[service|operation]`, `[fieldId|field_id]` (`src/farmbench/tools/registry.ts#REQUIRED_TOOL_ARGS`).
3. **Availability.** `externalLaborAllowed(state)` must be true; the dispatcher repeats the gate.
4. **Handler validation.** service → bookOnly/startDay → field exists/not energy/no land enterprise
   (plant/drill) → tillage/tiling special cases → acres safe integer ≤ field acres.
5. **Booking branch.** `startDay` in 1..365 and not today; `endDay` in `startDay..365`; no overlapping
   same-field same-service booking; `cancellationPct` must be 25% if supplied; at most
   `FOUNDATION_BOUNDS.maxContractorTerms` (32) bookings; eight-week horizon check.
6. **Engine.** `bookContractor` quotes the week, applies own bookings + standing, caps at the
   physical pool, and returns a locked booking at the published quote.
7. **Persisted.** The scheduled item above; no work order and no cash at this point.
8. **Observation.** `contractor.bookings` exposes id, due day/year, service, field, week, crew days,
   rate, locked cost, stand stage, enabling tool, remaining capacity, cancellation penalty,
   `enablingApplied`.
9. **Ledger/NAV.** No posting at booking; NAV counts the locked cost as an obligation (CD-01).
10. **Recovery.** A booking that never enables work defers three times and forfeits 25% with −3
    standing; `cancel_contractor_booking` does the same on demand.

## Findings

- CD-06 (Medium): eight-week horizon.
- CD-08 (Medium): capacity checked in one week while reserved across two; readouts disagree.
- CD-12 (Medium): no recovery once a plant order named the booking and later failed.
- CD-13 (Medium): zoned path accepts `bookingId` but stamps only `contractorBookingId`.
- CD-09 (Medium): future-year bookings are not counted against the pool.
- CD-10 (Medium): horizon check is week-of-year based.
