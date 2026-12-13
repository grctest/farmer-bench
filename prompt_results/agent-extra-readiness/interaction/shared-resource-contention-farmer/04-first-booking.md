# Stage 4 - First booking: does `bookContractor` commit a reservation and deduct crew days?

## Design intent

`lat.md/machinery-labor.md#Contractor capacity`: `bookContractor` reserves crew days against the pool and the anti-exploit is that `offeredRateCents` cannot create crews.

## What the code does

`bookContractor` (`src/farmbench/engine/contractor-capacity.ts:354-431`):

- rejects non-positive/non-integer `crewDays` (`:367-369`),
- resolves a per-week booked-days reader (`:370-373`) and a context (`:374-379`),
- quotes the week (`:380`) and computes `remainingCapacityPct`
  (`contractorAdjustedRemainingPct`, `:381-384`),
- computes `physicalFreePct` from NPC booked + agent booked (`:388-391`),
- `availableCrewDays = min(floor(remainingPct*pool), floor(physicalFreePct*pool))`
  (`:392-395`),
- returns a locked booking with the quoted rate only if
  `remainingCapacityPct > 0 && crewDays <= availableCrewDays` (`:396-411`);
  otherwise `CONTRACTOR_UNAVAILABLE` with `nextAvailableWeek`
  (`:413-430`).
- `offeredRateCents` is accepted but never read for allocation, rate or
  forfeiture (`:346-352` doc, `:354-365` signature).

Live caller: `hire_contractor` (`src/farmbench/tools/registry/machinery/hire-contractor.ts:544-554`
for a future window; `:711` for the current week). A successful booking is persisted as a
`contractor_booking` scheduled item with quantity = crew days, rate, locked cost and dates
(`:630-700`).

## What works

The reservation is real: crew days are bounded by both the adjusted and the physical pool, the offered price cannot expand the pool, and a successful booking is persisted with its locked cost so later bookings see it. A booking that does not fit is refused with a next-week hint computed from the same context (`:415-424`).

## What is broken or missing

- The `nextAvailableWeek` hint uses `contextForWeek(weekIndex)` for the first week and `contextForWeek(weekIndex + offset)` for later ones (`:418-424`), but `contextForWeek` is built from `bookedCrewDaysForWeek`, which for future weeks still filters the current clock year (F2). The hint can therefore name a week that a real retry refuses.
- The pool is checked per service; a booking that succeeds consumes no resource other than its service's week pool (no machine/operator slot), which matches the recorded-only vs immediate-effect split but is worth stating: the contractor booking is *not* debited from the scheduler's crew slots (see the capacity report F1).

## How to fix

Fix the year scoping (F2). If the hint and the booking should agree, have both use one `contextForYearWeek(yearIndex, weekIndex)` helper.

## Runtime status

Not re-probed.
